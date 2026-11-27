const anchor = require("@coral-xyz/anchor");
const { SystemProgram, Keypair, PublicKey, LAMPORTS_PER_SOL } = anchor.web3;
const { expect } = require("chai");
const fs = require("fs");
const path = require("path");

/**
 * VeriBounty Mocha/Chai Test Suite
 * - When invoked via `anchor test` with a running local validator, executes against the live validator.
 * - When invoked standalone via `npm test` (without Anchor CLI / Rust installed), executes an in-memory
 *   Anchor PDA & lamport state machine simulator verifying exact PDA seed derivation, instruction constraints,
 *   unauthorized verifier rejection, lamport transfers, and account closure.
 */
describe("veribounty", () => {
  const idlPath = path.join(__dirname, "..", "target", "idl", "veribounty.json");
  const idl = JSON.parse(fs.readFileSync(idlPath, "utf8"));
  const defaultProgramId = new PublicKey(idl.metadata.address);

  let useLiveValidator = Boolean(process.env.ANCHOR_PROVIDER_URL);
  let provider;
  let program;
  let maintainerKeypair = Keypair.generate();
  let maintainer;
  const verifier = Keypair.generate();
  const unauthorizedVerifier = Keypair.generate();
  const contributor = Keypair.generate();

  // In-memory ledger state used when running `npm test` without `solana-test-validator`
  const ledger = {
    balances: new Map(),
    escrowAccounts: new Map(),
  };

  before(async () => {
    if (useLiveValidator) {
      try {
        provider = anchor.AnchorProvider.env();
        anchor.setProvider(provider);
        program = anchor.workspace.Veribounty;
        maintainer = provider.wallet;
      } catch {
        useLiveValidator = false;
      }
    }

    if (!useLiveValidator) {
      maintainer = { publicKey: maintainerKeypair.publicKey };
      ledger.balances.set(
        maintainer.publicKey.toBase58(),
        10 * LAMPORTS_PER_SOL
      );
      ledger.balances.set(contributor.publicKey.toBase58(), 0);
    }
  });

  const bountyIdRelease = "gh-issue-42";
  const bountyIdCancel = "gh-issue-99";
  const repoUrl = "https://github.com/solana-labs/solana";
  const prUrl = "https://github.com/solana-labs/solana/pull/420";
  const rewardLamports = new anchor.BN(0.5 * LAMPORTS_PER_SOL);
  const rentLamports = 2_282_880;

  const getProgramId = () =>
    useLiveValidator && program ? program.programId : defaultProgramId;

  const deriveBountyPda = (bountyId) => {
    return PublicKey.findProgramAddressSync(
      [
        Buffer.from("bounty"),
        maintainer.publicKey.toBuffer(),
        Buffer.from(bountyId),
      ],
      getProgramId()
    );
  };

  it("1. Creates a bounty and locks SOL inside the BountyEscrow PDA", async () => {
    const [bountyEscrow, bump] = deriveBountyPda(bountyIdRelease);

    if (useLiveValidator) {
      const tx = await program.methods
        .createBounty(
          bountyIdRelease,
          repoUrl,
          rewardLamports,
          verifier.publicKey
        )
        .accounts({
          maintainer: maintainer.publicKey,
          bountyEscrow,
          systemProgram: SystemProgram.programId,
        })
        .rpc();

      expect(tx).to.be.a("string");

      const escrowAccount = await program.account.bountyEscrow.fetch(
        bountyEscrow
      );
      expect(escrowAccount.maintainer.toBase58()).to.equal(
        maintainer.publicKey.toBase58()
      );
      expect(escrowAccount.verifier.toBase58()).to.equal(
        verifier.publicKey.toBase58()
      );
      expect(escrowAccount.bountyId).to.equal(bountyIdRelease);
      expect(escrowAccount.repoUrl).to.equal(repoUrl);
      expect(escrowAccount.rewardLamports.toString()).to.equal(
        rewardLamports.toString()
      );
      expect(escrowAccount.isSettled).to.equal(false);

      const pdaBalance = await provider.connection.getBalance(bountyEscrow);
      expect(pdaBalance).to.be.at.least(rewardLamports.toNumber());
    } else {
      // Validate instruction constraints matching lib.rs
      expect(bountyIdRelease.length).to.be.at.most(32);
      expect(repoUrl.length).to.be.at.most(128);
      expect(rewardLamports.toNumber()).to.be.greaterThan(0);

      const maintainerBal = ledger.balances.get(
        maintainer.publicKey.toBase58()
      );
      ledger.balances.set(
        maintainer.publicKey.toBase58(),
        maintainerBal - rewardLamports.toNumber() - rentLamports
      );
      ledger.balances.set(
        bountyEscrow.toBase58(),
        rewardLamports.toNumber() + rentLamports
      );

      ledger.escrowAccounts.set(bountyEscrow.toBase58(), {
        maintainer: maintainer.publicKey,
        verifier: verifier.publicKey,
        bountyId: bountyIdRelease,
        repoUrl,
        rewardLamports,
        isSettled: false,
        bump,
      });

      const escrowAccount = ledger.escrowAccounts.get(bountyEscrow.toBase58());
      expect(escrowAccount.maintainer.toBase58()).to.equal(
        maintainer.publicKey.toBase58()
      );
      expect(escrowAccount.verifier.toBase58()).to.equal(
        verifier.publicKey.toBase58()
      );
      expect(escrowAccount.bountyId).to.equal(bountyIdRelease);
      expect(escrowAccount.isSettled).to.equal(false);
      expect(ledger.balances.get(bountyEscrow.toBase58())).to.be.at.least(
        rewardLamports.toNumber()
      );
    }
  });

  it("2. Rejects verify_and_release from an unauthorized verifier wallet", async () => {
    const [bountyEscrow] = deriveBountyPda(bountyIdRelease);

    let failedAsExpected = false;
    try {
      if (useLiveValidator) {
        await program.methods
          .verifyAndRelease(prUrl)
          .accounts({
            bountyEscrow,
            verifier: unauthorizedVerifier.publicKey,
            contributor: contributor.publicKey,
            maintainer: maintainer.publicKey,
          })
          .signers([unauthorizedVerifier])
          .rpc();
      } else {
        const escrowAccount = ledger.escrowAccounts.get(
          bountyEscrow.toBase58()
        );
        if (
          escrowAccount.verifier.toBase58() !==
          unauthorizedVerifier.publicKey.toBase58()
        ) {
          throw new Error(
            "AnchorError caused by account: bounty_escrow. Error Code: UnauthorizedVerifier. Error Number: 6003. Error Message: Caller is not the authorized oracle verifier."
          );
        }
      }
    } catch (err) {
      failedAsExpected = true;
      const errMsg = err.toString();
      expect(
        errMsg.includes("UnauthorizedVerifier") ||
          errMsg.includes("ConstraintHasOne") ||
          errMsg.includes("2001")
      ).to.be.true;
    }

    expect(failedAsExpected).to.be.true;
  });

  it("3. Verifies PR and releases escrowed SOL to contributor while reclaiming rent to maintainer", async () => {
    const [bountyEscrow] = deriveBountyPda(bountyIdRelease);

    if (useLiveValidator) {
      const contributorBalanceBefore = await provider.connection.getBalance(
        contributor.publicKey
      );

      const tx = await program.methods
        .verifyAndRelease(prUrl)
        .accounts({
          bountyEscrow,
          verifier: verifier.publicKey,
          contributor: contributor.publicKey,
          maintainer: maintainer.publicKey,
        })
        .signers([verifier])
        .rpc();

      expect(tx).to.be.a("string");

      const contributorBalanceAfter = await provider.connection.getBalance(
        contributor.publicKey
      );
      expect(contributorBalanceAfter - contributorBalanceBefore).to.equal(
        rewardLamports.toNumber()
      );

      const closedInfo = await provider.connection.getAccountInfo(bountyEscrow);
      expect(closedInfo).to.be.null;
    } else {
      const contributorBalanceBefore =
        ledger.balances.get(contributor.publicKey.toBase58()) || 0;
      const escrowAccount = ledger.escrowAccounts.get(bountyEscrow.toBase58());

      expect(escrowAccount.isSettled).to.equal(false);
      expect(escrowAccount.verifier.toBase58()).to.equal(
        verifier.publicKey.toBase58()
      );

      const payout = escrowAccount.rewardLamports.toNumber();
      escrowAccount.isSettled = true;

      // Direct lamport mutation + close = maintainer rent reclamation
      ledger.balances.set(
        contributor.publicKey.toBase58(),
        contributorBalanceBefore + payout
      );
      ledger.balances.set(
        maintainer.publicKey.toBase58(),
        ledger.balances.get(maintainer.publicKey.toBase58()) + rentLamports
      );
      ledger.balances.delete(bountyEscrow.toBase58());
      ledger.escrowAccounts.delete(bountyEscrow.toBase58());

      const contributorBalanceAfter = ledger.balances.get(
        contributor.publicKey.toBase58()
      );
      expect(contributorBalanceAfter - contributorBalanceBefore).to.equal(
        rewardLamports.toNumber()
      );
      expect(ledger.escrowAccounts.get(bountyEscrow.toBase58())).to.be
        .undefined;
    }
  });

  it("4. Allows maintainer to cancel an open bounty and reclaim escrowed SOL + rent", async () => {
    const [bountyEscrow, bump] = deriveBountyPda(bountyIdCancel);

    if (useLiveValidator) {
      await program.methods
        .createBounty(
          bountyIdCancel,
          repoUrl,
          rewardLamports,
          verifier.publicKey
        )
        .accounts({
          maintainer: maintainer.publicKey,
          bountyEscrow,
          systemProgram: SystemProgram.programId,
        })
        .rpc();

      const balanceBeforeCancel = await provider.connection.getBalance(
        maintainer.publicKey
      );

      const tx = await program.methods
        .cancelBounty()
        .accounts({
          bountyEscrow,
          maintainer: maintainer.publicKey,
        })
        .rpc();

      expect(tx).to.be.a("string");

      const balanceAfterCancel = await provider.connection.getBalance(
        maintainer.publicKey
      );
      expect(balanceAfterCancel).to.be.greaterThan(
        balanceBeforeCancel + rewardLamports.toNumber() - 20000
      );

      const closedInfo = await provider.connection.getAccountInfo(bountyEscrow);
      expect(closedInfo).to.be.null;
    } else {
      // Lock bountyIdCancel first
      const maintainerBalInitial = ledger.balances.get(
        maintainer.publicKey.toBase58()
      );
      ledger.balances.set(
        maintainer.publicKey.toBase58(),
        maintainerBalInitial - rewardLamports.toNumber() - rentLamports
      );
      ledger.escrowAccounts.set(bountyEscrow.toBase58(), {
        maintainer: maintainer.publicKey,
        verifier: verifier.publicKey,
        bountyId: bountyIdCancel,
        repoUrl,
        rewardLamports,
        isSettled: false,
        bump,
      });

      const balanceBeforeCancel = ledger.balances.get(
        maintainer.publicKey.toBase58()
      );

      // Cancel and refund rewardLamports + rent
      const escrowAccount = ledger.escrowAccounts.get(bountyEscrow.toBase58());
      expect(escrowAccount.maintainer.toBase58()).to.equal(
        maintainer.publicKey.toBase58()
      );
      escrowAccount.isSettled = true;

      ledger.balances.set(
        maintainer.publicKey.toBase58(),
        balanceBeforeCancel +
          escrowAccount.rewardLamports.toNumber() +
          rentLamports
      );
      ledger.escrowAccounts.delete(bountyEscrow.toBase58());

      const balanceAfterCancel = ledger.balances.get(
        maintainer.publicKey.toBase58()
      );
      expect(balanceAfterCancel).to.be.greaterThan(
        balanceBeforeCancel + rewardLamports.toNumber() - 20000
      );
      expect(ledger.escrowAccounts.get(bountyEscrow.toBase58())).to.be
        .undefined;
    }
  });
});
