import { createStage } from '../stage.js'
import { buildBoard } from '../board.js'

// 首页 / 第 1 课的主视觉:一块可以随手转着看的开发板,两颗 LED 是亮的
export function createHeroScene(container, { autoRotate = true, mask = 'green', pos = [-48, 72, 96], target = [0, 1, 1] } = {}) {
  const stage = createStage(container, { pos, target, autoRotate, floorY: -4.45, minDist: 45, maxDist: 240 })
  const board = buildBoard({ mask })
  stage.scene.add(board.group)
  board.setLed('D2', 1)
  stage.onFrame((dt, t) => {
    // 板载 LED 在「呼吸」,提示这是一块活着的板子
    board.setLed('D3', t % 1.6 < 0.8 ? 1 : 0)
  })
  return { stage, board, dispose: () => stage.dispose(), setMask: (k) => board.setMask(k) }
}
