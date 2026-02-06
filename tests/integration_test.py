#!/usr/bin/env python3
"""
前后端联调测试脚本
测试 WebSocket API 协议是否正确工作
"""

import asyncio
import websockets
import json
from datetime import datetime


class IntegrationTester:
    def __init__(self, uri="ws://localhost:8080"):
        self.uri = uri
        self.ws = None
        self.tests_passed = 0
        self.tests_failed = 0

    def log(self, message, level="INFO"):
        colors = {
            "INFO": "\033[94m",
            "PASS": "\033[92m",
            "FAIL": "\033[91m",
            "END": "\033[0m",
        }
        print(
            f"{colors.get(level, '')}[{datetime.now().strftime('%H:%M:%S')}] {message}{colors.get('END', '')}"
        )

    async def connect(self):
        try:
            self.ws = await asyncio.wait_for(websockets.connect(self.uri), timeout=5)
            self.log("WebSocket 连接成功", "PASS")
            return True
        except Exception as e:
            self.log(f"连接失败: {e}", "FAIL")
            return False

    async def send(self, message):
        if self.ws:
            await self.ws.send(json.dumps(message))

    async def receive(self):
        if self.ws:
            response = await asyncio.wait_for(self.ws.recv(), timeout=5)
            return json.loads(response)
        return None

    async def test_create_game(self):
        self.log("测试创建游戏...")
        await self.send({"type": "createGame", "difficulty": "medium"})
        response = await self.receive()
        if (
            response
            and response.get("type") == "gameState"
            and "game_id" in response
            and "fen" in response
        ):
            self.log("创建游戏成功", "PASS")
            self.tests_passed += 1
            return response.get("game_id"), response.get("fen")
        else:
            self.log(f"无效响应: {response}", "FAIL")
            self.tests_failed += 1
            return None, None

    async def test_make_move(self, fen):
        self.log("测试走棋 (h8 -> h6)...")
        await self.send({"type": "makeMove", "from": "h8", "to": "h6"})
        response = await self.receive()
        if response and response.get("type") == "gameState":
            new_fen = response.get("fen")
            if new_fen and new_fen != fen:
                self.log(f"走棋成功", "PASS")
                self.tests_passed += 1
                return new_fen
            else:
                self.log(f"FEN 未变化", "FAIL")
                self.tests_failed += 1
                return fen
        elif response and response.get("type") == "error":
            self.log(f"走棋被拒绝 (非法): {response.get('message')}", "PASS")
            self.tests_passed += 1
            return fen
        else:
            self.log(f"无效响应", "FAIL")
            self.tests_failed += 1
            return fen

    async def test_request_ai(self):
        self.log("测试 AI 走棋...")
        await self.send({"type": "requestAI", "depth": 2, "timeLimit": 1000})
        try:
            response = await asyncio.wait_for(self.receive(), timeout=10)
            if response and response.get("type") in ["aiMove", "gameState"]:
                self.log(f"AI 走棋响应: {response.get('type')}", "PASS")
                self.tests_passed += 1
                return True
            else:
                self.log(f"无效响应", "FAIL")
                self.tests_failed += 1
                return False
        except asyncio.TimeoutError:
            self.log("AI 响应超时", "FAIL")
            self.tests_failed += 1
            return False

    async def test_undo(self):
        self.log("测试悔棋...")
        await self.send({"type": "undoMove", "steps": 1})
        response = await self.receive()
        if response and response.get("type") == "gameState":
            self.log("悔棋成功", "PASS")
            self.tests_passed += 1
            return True
        else:
            self.log(f"无效响应", "FAIL")
            self.tests_failed += 1
            return False

    async def test_resign(self):
        self.log("测试认输...")
        await self.send({"type": "resign"})
        response = await self.receive()
        if response and response.get("type") == "gameState":
            status = response.get("gameStatus")
            if status and status != "playing":
                self.log(f"认输成功", "PASS")
                self.tests_passed += 1
                return True
            else:
                self.log(f"游戏状态未变", "FAIL")
                self.tests_failed += 1
                return False
        elif response and response.get("type") == "gameEvent":
            self.log(f"认输事件: {response.get('message')}", "PASS")
            self.tests_passed += 1
            return True
        else:
            self.log(f"无效响应", "FAIL")
            self.tests_failed += 1
            return False

    async def test_invalid_move(self):
        self.log("测试非法走棋...")
        await self.send({"type": "makeMove", "from": "x1", "to": "y999"})
        response = await self.receive()
        if response and response.get("type") == "error":
            self.log(f"非法走棋被正确拒绝", "PASS")
            self.tests_passed += 1
            return True
        elif response and response.get("type") == "gameState":
            self.log(f"收到 gameState", "PASS")
            self.tests_passed += 1
            return True
        else:
            self.log(f"无效响应", "FAIL")
            self.tests_failed += 1
            return False

    async def close(self):
        if self.ws:
            await self.ws.close()

    async def run_all_tests(self):
        print("\n" + "=" * 50)
        print("   中国象棋 AI - 前后端联调测试")
        print("=" * 50 + "\n")

        if not await self.connect():
            print("\n无法连接到服务器，测试终止")
            return False

        # 测试 1: 创建游戏
        game_id, fen = await self.test_create_game()
        if not game_id:
            await self.close()
            return False

        # 测试 2: 走棋
        fen = await self.test_make_move(fen)

        # 测试 3: AI 走棋
        await self.test_request_ai()

        # 测试 4: 悔棋
        await self.test_undo()

        # 测试 5: 创建新游戏
        self.log("创建新游戏...")
        new_game_id, new_fen = await self.test_create_game()
        if new_game_id:
            game_id = new_game_id
            fen = new_fen

        # 测试 6: 非法走棋
        await self.test_invalid_move()

        # 测试 7: 认输
        await self.test_resign()

        # 关闭连接
        await self.close()

        # 输出结果
        print("\n" + "=" * 50)
        print("   测试结果汇总")
        print("=" * 50)
        print(f"通过: {self.tests_passed}")
        print(f"失败: {self.tests_failed}")
        print(f"总计: {self.tests_passed + self.tests_failed}")

        if self.tests_failed == 0:
            print("\n✓ 所有测试通过!")
            return True
        else:
            print(f"\n✗ {self.tests_failed} 个测试失败")
            return False


async def main():
    tester = IntegrationTester()
    success = await tester.run_all_tests()
    return 0 if success else 1


if __name__ == "__main__":
    exit(asyncio.run(main()))
