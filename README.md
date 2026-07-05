# 任务管理器 (Todo App)

一个简单、清晰、可扩展的浏览器端任务管理器示例项目。React 18 + TypeScript + Vite。

## 功能

- ✅ 创建任务（含标题与描述）
- ✅ 查看任务列表
- ✅ 标记任务为完成 / 取消完成
- ✅ 查看任务详情
- ✅ 删除任务（带确认）

数据保存在浏览器 `localStorage`，无需后端。

## 快速开始

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 生产构建
npm run build

# 预览生产构建
npm run preview
```

开发服务器默认运行在 http://localhost:5173

## 测试

```bash
# 单元 + 集成测试（Vitest）
npm run test
npm run test:watch      # 监听模式
npm run test:coverage   # 含覆盖率报告

# 端到端测试（Playwright）
npx playwright install  # 首次需安装浏览器
npm run e2e
```

## 代码质量

```bash
npm run lint            # ESLint 检查
npm run format:check    # Prettier 检查
npm run typecheck       # TypeScript 类型检查
```

## 项目结构

```text
src/
├── components/           # 共享 UI 组件（设计系统）
│   ├── Button.tsx
│   ├── Input.tsx
│   ├── Modal.tsx
│   ├── Toast.tsx
│   └── EmptyState.tsx
├── features/tasks/       # 任务管理功能模块
│   ├── components/       # TaskForm, TaskList, TaskItem, TaskDetail, ConfirmDialog
│   ├── hooks/            # useTasks
│   ├── repository/       # TaskRepository 接口 + LocalStorageTaskRepository 实现
│   ├── types.ts
│   └── validation.ts
├── i18n/zh-CN.ts         # 中央化中文文案
├── lib/storage.ts        # localStorage 安全适配器
├── styles/tokens.css     # Tailwind + 设计令牌
├── App.tsx
└── main.tsx

tests/
├── unit/                 # 单元测试
├── integration/          # 集成测试
└── e2e/                  # 端到端测试
```

## 设计文档

完整设计文档在 `specs/001-todo-app/`：

- [spec.md](specs/001-todo-app/spec.md) — 功能规格（用户故事、需求、成功标准）
- [plan.md](specs/001-todo-app/plan.md) — 实施计划（技术栈、章程合规）
- [data-model.md](specs/001-todo-app/data-model.md) — 数据模型
- [contracts/ui-contracts.md](specs/001-todo-app/contracts/ui-contracts.md) — UI 契约
- [contracts/storage-repo.md](specs/001-todo-app/contracts/storage-repo.md) — 持久化契约
- [quickstart.md](specs/001-todo-app/quickstart.md) — 验证指南

## 项目章程

参见 [`.specify/memory/constitution.md`](.specify/memory/constitution.md)，涵盖代码质量、测试标准、用户体验一致性、性能要求四大核心原则。
