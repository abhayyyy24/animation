import { useState } from 'react';
import { BuildingScene, DeskScene, FlowScene, HubScene, JourneyScene, MetroScene, SCENES, SplitScene, SwitchScene } from './flow-diagram';

const WIDTHS = [
  { id: 'full', label: 'full', px: null },
  { id: 'desktop', label: '1440', px: 1440 },
  { id: 'tablet', label: '768', px: 768 },
  { id: 'mobile', label: '375', px: 375 },
] as const;

const LAYOUTS = [
  { id: 'desk', name: 'H · One desk', note: 'a front desk buried in paper; Akeera OS drops in, the paper folds into one screen, the desk is left clear', Comp: DeskScene },
  { id: 'switch', name: 'G · Switch on', note: 'one hospital: today (paper, tangle, queue), then Akeera OS rises and every room changes as the wave reaches it', Comp: SwitchScene },
  { id: 'pipeline', name: 'A · Pipeline', note: 'inputs → Akeera OS → hospital floor → outcomes', Comp: FlowScene },
  { id: 'hub', name: 'B · Hub', note: 'Akeera OS in the middle, every department wired to it', Comp: HubScene },
  { id: 'building', name: 'C · Building', note: 'exploded hospital floors, Akeera OS as the spine through every floor', Comp: BuildingScene },
  { id: 'journey', name: 'D · Journey', note: 'a patient walks the hospital; Akeera OS is the digital layer above that records every stop', Comp: JourneyScene },
  { id: 'split', name: 'E · Split', note: 'the same hospital today (paper, tangled hand-offs) and connected through Akeera OS', Comp: SplitScene },
  { id: 'metro', name: 'F · Metro (2D)', note: 'a transit map: Akeera OS is the interchange, every story is a line, stations are features, the terminal is the outcome', Comp: MetroScene },
] as const;

export function App() {
  const [sceneId, setSceneId] = useState(() => new URLSearchParams(location.search).get('scene') ?? 'common');
  const [width, setWidth] = useState<(typeof WIDTHS)[number]['id']>('full');
  const [still, setStill] = useState(false);
  const [bg, setBg] = useState<'white' | 'site'>('white');
  const [run, setRun] = useState(0);

  const scene = SCENES.find((s) => s.id === sceneId) ?? SCENES[0];
  const px = WIDTHS.find((w) => w.id === width)!.px;

  return (
    <div className="page" data-bg={bg}>
      <header className="bar">
        <strong>Akeera flow playground</strong>
        <div className="group">
          {SCENES.map((s) => (
            <button key={s.id} className={s.id === sceneId ? 'on' : ''} onClick={() => setSceneId(s.id)}>
              {s.name}
            </button>
          ))}
        </div>
        <div className="group">
          {WIDTHS.map((w) => (
            <button key={w.id} className={w.id === width ? 'on' : ''} onClick={() => setWidth(w.id)}>
              {w.label}
            </button>
          ))}
        </div>
        <div className="group">
          <button className={still ? 'on' : ''} onClick={() => setStill((v) => !v)}>reduced motion</button>
          <button onClick={() => setBg((b) => (b === 'white' ? 'site' : 'white'))}>bg: {bg}</button>
          <button onClick={() => setRun((r) => r + 1)}>replay</button>
        </div>
      </header>

      <p className="note">{scene.description}</p>

      {LAYOUTS.map(({ id, name, note, Comp }) => (
        <section key={id} className="layout">
          <h2>
            {name} <span>{note}</span>
          </h2>
          <div className="stage" style={{ maxWidth: px ?? undefined }}>
            <Comp key={`${scene.id}-${run}-${still}`} config={scene} reducedMotion={still || undefined} />
          </div>
        </section>
      ))}
    </div>
  );
}
