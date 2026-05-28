# EIP-8004 合约开发计划

> 目标：实现 EIP-8004 三大核心注册表（Identity / Reputation / Validation）
> 框架：Hardhat + OpenZeppelin v5 + Ethers v6
> 状态：✅ 已完成 MVP，20 项测试全部通过

---

## 一、项目架构

```
.
├── contracts/
│   ├── IdentityRegistry.sol      # ERC-721 身份注册表
│   ├── ReputationRegistry.sol    # 链上声誉/反馈系统
│   └── ValidationRegistry.sol    # 链上验证请求与响应
├── test/
│   └── EIP8004.test.js           # 20 项单元测试
├── scripts/
│   └── deploy.js                 # 部署脚本
├── hardhat.config.js             # Hardhat 配置
└── DEVELOPMENT_PLAN.md           # 本文件
```

---

## 二、核心合约设计

### 2.1 IdentityRegistry（身份注册表）

**继承**: `ERC721URIStorage`, `EIP712`

| 功能 | 说明 |
|------|------|
| `register()` / `register(string)` / `register(string, MetadataEntry[])` | 注册 Agent，铸造 ERC-721 NFT |
| `setAgentURI(uint256, string)` | 更新 Agent 注册文件 URI |
| `setAgentWallet(uint256, address, uint256, bytes)` | 设置收款地址，需新地址的 **EIP-712 签名** |
| `unsetAgentWallet(uint256)` | 清空收款地址 |
| `getMetadata` / `setMetadata` | 通用键值对元数据存储 |
| `_update` 重写 | **转让时自动清空 `agentWallet`** |

**安全机制**:
- `agentWallet` 为保留键，不可通过 `setMetadata` 修改
- `setAgentWallet` 使用 `SignatureChecker.isValidSignatureNow` 同时支持 **EOA 签名** 和 **ERC-1271 智能合约钱包**
- 所有写操作检查 `owner / approved / operator` 权限

### 2.2 ReputationRegistry（声誉注册表）

**模式**: 独立合约，`initialize(IdentityRegistry)` 绑定身份合约

| 功能 | 说明 |
|------|------|
| `giveFeedback(...)` | 提交带标签的定点数评分（`int128 value` + `uint8 decimals`） |
| `revokeFeedback(...)` | 撤销自己提交的反馈 |
| `appendResponse(...)` | 对反馈追加链下回应（仅事件） |
| `getSummary(...)` | 按客户端地址和标签聚合统计 |
| `readFeedback` / `readAllFeedback` | 单条 / 批量读取 |

**防作弊**:
- Agent 所有者及其授权操作者 **不可** 给自己评分
- 支持按 `clientAddress` 过滤，抵御女巫攻击

### 2.3 ValidationRegistry（验证注册表）

| 功能 | 说明 |
|------|------|
| `validationRequest(validator, agentId, requestURI, requestHash)` | Agent 发起验证请求 |
| `validationResponse(requestHash, response, ...)` | 验证者提交结果（0-100） |
| `getValidationStatus` / `getSummary` | 查询状态与聚合统计 |

**设计**: `response = 255` 表示未响应，0-100 为实际结果，支持多次更新同一请求。

---

## 三、开发里程碑

| 阶段 | 任务 | 状态 |
|------|------|------|
| **Phase 0** | 初始化 Hardhat 项目，安装 OpenZeppelin、Chai Matchers | ✅ |
| **Phase 1** | 实现 IdentityRegistry 合约（注册、URI、Wallet、Metadata） | ✅ |
| **Phase 2** | 实现 ReputationRegistry 合约（反馈、撤销、聚合） | ✅ |
| **Phase 3** | 实现 ValidationRegistry 合约（请求、响应、统计） | ✅ |
| **Phase 4** | 编写 20 项单元测试，全部通过 | ✅ |
| **Phase 5** | 编写部署脚本 | ✅ |
| **Phase 6** | 部署至测试网（Sepolia / Holesky） | ⬜ |
| **Phase 7** | 编写 Agent 注册文件 JSON Schema 与示例 | ⬜ |
| **Phase 8** | 集成 The Graph Subgraph 索引事件数据 | ⬜ |
| **Phase 9** | 前端 DApp（Agent 浏览、评分、验证查询） | ⬜ |

---

## 四、常用命令

```bash
# 编译合约
npm run compile

# 运行测试
npm run test

# 启动本地节点
npm run node

# 部署到本地网络
npm run deploy:local

# 部署到测试网（需配置私钥和 RPC）
npx hardhat run scripts/deploy.js --network sepolia
```

---

## 五、部署顺序

```
1. IdentityRegistry.deploy("EIP8004Agent", "AGENT")
2. ReputationRegistry.deploy()  → initialize(identityAddress)
3. ValidationRegistry.deploy()  → initialize(identityAddress)
```

> 后两个注册表依赖 IdentityRegistry 地址，必须先部署 IdentityRegistry。

---

## 六、后续优化方向

1. **Gas 优化**: `readAllFeedback` / `getSummary` 的循环统计可引入 off-chain index（Subgraph）
2. **可升级**: 使用 OpenZeppelin `Initializable` + UUPS 代理模式
3. **ENS 集成**: 注册文件支持 ENS 反向解析
4. **x402 支付**: 在反馈文件中嵌入 `proofOfPayment` 字段
5. **跨链**: 部署多链单例，通过 CCIP / LayerZero 同步信任信号
