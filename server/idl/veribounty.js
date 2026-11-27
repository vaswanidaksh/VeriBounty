export default {
  version: "0.1.0",
  name: "veribounty",
  instructions: [
    {
      name: "createBounty",
      accounts: [
        { name: "maintainer", isMut: true, isSigner: true },
        { name: "bountyEscrow", isMut: true, isSigner: false },
        { name: "systemProgram", isMut: false, isSigner: false },
      ],
      args: [
        { name: "bountyId", type: "string" },
        { name: "repoUrl", type: "string" },
        { name: "rewardLamports", type: "u64" },
        { name: "verifier", type: "publicKey" },
      ],
    },
    {
      name: "verifyAndRelease",
      accounts: [
        { name: "bountyEscrow", isMut: true, isSigner: false },
        { name: "verifier", isMut: false, isSigner: true },
        { name: "contributor", isMut: true, isSigner: false },
        { name: "maintainer", isMut: true, isSigner: false },
      ],
      args: [{ name: "prUrl", type: "string" }],
    },
    {
      name: "cancelBounty",
      accounts: [
        { name: "bountyEscrow", isMut: true, isSigner: false },
        { name: "maintainer", isMut: true, isSigner: true },
      ],
      args: [],
    },
  ],
  accounts: [
    {
      name: "BountyEscrow",
      type: {
        kind: "struct",
        fields: [
          { name: "maintainer", type: "publicKey" },
          { name: "verifier", type: "publicKey" },
          { name: "bountyId", type: "string" },
          { name: "repoUrl", type: "string" },
          { name: "rewardLamports", type: "u64" },
          { name: "isSettled", type: "bool" },
          { name: "bump", type: "u8" },
        ],
      },
    },
  ],
  errors: [
    {
      code: 6000,
      name: "StringTooLong",
      msg: "String exceeds maximum allowed length",
    },
    {
      code: 6001,
      name: "InvalidAmount",
      msg: "Reward amount must be greater than zero",
    },
    {
      code: 6002,
      name: "AlreadySettled",
      msg: "Bounty has already been settled or cancelled",
    },
    {
      code: 6003,
      name: "UnauthorizedVerifier",
      msg: "Caller is not the authorized oracle verifier",
    },
    {
      code: 6004,
      name: "UnauthorizedMaintainer",
      msg: "Caller is not the bounty maintainer",
    },
  ],
  metadata: {
    address: "Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS",
  },
};
