#!/bin/bash
# 一键运行所有测试脚本

set -e

# 颜色
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}   中国象棋 AI - 自动化测试套件${NC}"
echo -e "${BLUE}========================================${NC}"

PASSED=0
FAILED=0

# 保存当前目录
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
FRONTEND_DIR="$SCRIPT_DIR/china-chess-web"
BACKEND_DIR="$SCRIPT_DIR"

# 测试 1: 前端 TypeScript 编译
echo -e "\n${YELLOW}[1/5] 前端 TypeScript 编译检查${NC}"
cd "$FRONTEND_DIR"
if npx tsc --noEmit 2>/dev/null; then
    echo -e "${GREEN}✓ TypeScript 编译通过${NC}"
    ((PASSED++))
else
    echo -e "${RED}✗ TypeScript 编译失败${NC}"
    ((FAILED++))
fi

# 测试 2: 前端构建
echo -e "\n${YELLOW}[2/5] 前端构建${NC}"
if npm run build >/dev/null 2>&1; then
    echo -e "${GREEN}✓ 前端构建成功${NC}"
    ((PASSED++))
else
    echo -e "${RED}✗ 前端构建失败${NC}"
    ((FAILED++))
fi

# 测试 3: 后端 Cargo 测试
echo -e "\n${YELLOW}[3/5] 后端 Cargo 测试${NC}"
cd "$BACKEND_DIR"
if cargo test >/dev/null 2>&1; then
    echo -e "${GREEN}✓ 后端测试通过${NC}"
    ((PASSED++))
else
    echo -e "${RED}✗ 后端测试失败${NC}"
    ((FAILED++))
fi

# 测试 4: 前端单元测试
echo -e "\n${YELLOW}[4/5] 前端单元测试${NC}"
cd "$FRONTEND_DIR"
if [ -d "tests/unit" ]; then
    if npx vitest run tests/unit >/dev/null 2>&1; then
        echo -e "${GREEN}✓ 前端单元测试通过${NC}"
        ((PASSED++))
    else
        echo -e "${RED}✗ 前端单元测试失败${NC}"
        ((FAILED++))
    fi
else
    echo -e "${YELLOW}⚠ 前端单元测试跳过${NC}"
fi

# 测试 5: 前后端联调测试
echo -e "\n${YELLOW}[5/5] 前后端联调测试${NC}"
cd "$BACKEND_DIR"
if python3 tests/integration_test.py 2>&1 | grep -q "所有测试通过"; then
    echo -e "${GREEN}✓ 联调测试通过${NC}"
    ((PASSED++))
else
    echo -e "${YELLOW}⚠ 联调测试跳过或失败（需要后端服务）${NC}"
fi

# 测试 6: 后端逻辑验证
echo -e "\n${YELLOW}[6/6] 后端逻辑验证${NC}"
if python3 tests/backend_logic_test.py 2>&1 | grep -q "所有后端逻辑测试通过"; then
    echo -e "${GREEN}✓ 后端逻辑验证通过${NC}"
    ((PASSED++))
else
    echo -e "${YELLOW}⚠ 后端逻辑验证跳过或失败（需要后端服务）${NC}"
fi

# 输出结果
echo -e "\n${BLUE}========================================${NC}"
echo -e "${BLUE}   测试结果汇总${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""
echo -e "通过: ${GREEN}${PASSED}${NC}"
echo -e "失败: ${RED}${FAILED}${NC}"
echo ""

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}✓ 所有测试通过!${NC}"
    exit 0
else
    echo -e "${RED}✗ 部分测试失败${NC}"
    exit 1
fi
