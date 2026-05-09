import mermaid from 'mermaid';
const code = `graph TD
  User((User))
  Vault[Vault]
  Bridge["Cross-Chain Bridge"]
  User -->|Stake| Vault
  Vault -.->|Withdraw| User
  Vault -->|Bridge Assets| Bridge
  Strategy["Strategy/Lending"]
  Bridge -->|Allocates Capital| Strategy
  Strategy -->|Generates Yield| Vault
  APY>"APY Calculation"]
  Strategy -.->|Yield Rate| APY
  APY -.->|Updates| User`;

console.log(code);
