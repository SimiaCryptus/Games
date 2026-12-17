import { test, expect } from '@playwright/test';
import {
  defineEpisode,
  demoClick,
  demoPressKey,
  getGameState,
  shootCue,
  showIntroSplash,
  showOutroSplash,
  startTable,
  waitForGameReady,
  waitForRallyEnd,
} from '../fixtures/demoHarness';

const NARRATION = {
  intro:
    'Table Two is the Three-Rail Lounge, where Pool meets Billiards around a central diamond island. Bank off cushions to stack carom bonuses.',
  spinDial:
    'In the bottom-left corner sits the Cue Ball English dial. Use the W, S, Q, and E keys — or drag the red dot — to apply follow, draw, and rail curve.',
  curvedBank:
    'With heavy right-hand English dialed in, watch the cue ball kiss the upper cushion and bend around the diamond island toward the object balls.',
  cameraFollow:
    'Press V or tap the Camera button to switch from the three-D Table view into dynamic Follow Cam, tracking the cue ball right down the felt.',
  cameraOverhead:
    'One more tap switches to Overhead view — ideal for lining up precision bank angles and reading tight pockets across the entire arena.',
  closing:
    'Master English spin and camera angles, and no rail shot is out of reach. Next, we head down the waxed lane for Bowling and Shuffleboard.',
} as const;

defineEpisode(
  test,
  {
    slug: '02-english-spin-and-caroms',
    title: 'Episode 2 — English Spin & 3D Cameras',
    testTitle: 'Episode 2: Three-Rail Lounge, English spin, and 3D camera cycling',
    narrationLines: Object.values(NARRATION),
  },
  async ({ page, demo, narrator, appUrl, paced }) => {
    await showIntroSplash(page, narrator, {
      badge: 'Episode 2',
      title: 'English Spin & 3D Cameras',
      subtitle: 'Bend bank shots with Billiards English and switch between 3D Table, Follow, and Overhead views.',
      commands: ['Spin (W/S/Q/E)', '3-Rail Carom', 'Camera (V)'],
    });

    await page.goto(appUrl);
    await waitForGameReady(page);
    const t2 = await startTable(page, 'circuit', 2);
    expect(t2.tableNumber).toBe(2);
    await expect(page.locator('#hud-table')).toContainText('Three-Rail Lounge');

    await narrator.say(page, NARRATION.intro);
    await demo.capture(
      page,
      'three-rail-lounge',
      'Table 2 (Three-Rail Lounge): Central diamond billiard island with four corner pockets and object balls.'
    );

    await narrator.speakDuring(page, NARRATION.spinDial, async () => {
      // Dial in follow + side English using keyboard shortcuts
      await demoPressKey(page, 'KeyW', paced);
      await demoPressKey(page, 'KeyW', paced);
      await demoPressKey(page, 'KeyE', paced);
      await demoPressKey(page, 'KeyE', paced);
      await demoPressKey(page, 'KeyE', paced);
      if (paced) await page.waitForTimeout(500);
    });
    await demo.capture(
      page,
      'english-spin-dial',
      'Spin widget in the bottom-left adjusted for forward follow and right-hand rail English.'
    );

    await narrator.speakDuring(page, NARRATION.curvedBank, async () => {
      // Bank off the upper rail with heavy right English around the diamond island
      await shootCue(page, 470, -340, 0.75, 0.45);
      if (paced) await page.waitForTimeout(1600);
      await waitForRallyEnd(page, paced, 6000);
    });

    await narrator.speakDuring(page, NARRATION.cameraFollow, async () => {
      const st = await getGameState(page);
      if (st.rendererMode === '3d') {
        await demoClick(page, page.locator('#btn-camera'), paced);
        const afterFollow = await getGameState(page);
        expect(afterFollow.cameraMode).toBe('follow');
      }
      // Fire a second shot so viewers see Follow Cam track the cue ball
      const ready = await getGameState(page);
      if (ready.phase === 'aim') {
        await shootCue(page, 460, 120, -0.4, 0.2);
      }
      if (paced) await page.waitForTimeout(1400);
    });
    await demo.capture(
      page,
      'camera-follow',
      'Dynamic 3D Follow Camera tracking the cue ball across the Three-Rail Lounge.'
    );

    await waitForRallyEnd(page, paced, 5000);

    await narrator.speakDuring(page, NARRATION.cameraOverhead, async () => {
      const st = await getGameState(page);
      if (st.rendererMode === '3d') {
        await demoClick(page, page.locator('#btn-camera'), paced);
        const afterOverhead = await getGameState(page);
        expect(afterOverhead.cameraMode).toBe('overhead');
      }
      await demoClick(page, page.locator('#btn-spin-reset'), paced);
      if (paced) await page.waitForTimeout(700);
    });
    await demo.capture(
      page,
      'camera-overhead',
      'Overhead 3D Camera view providing a clear top-down read of rails, pockets, and diamond geometry.'
    );

    await narrator.say(page, NARRATION.closing);
    await showOutroSplash(page, narrator);
  }
);
