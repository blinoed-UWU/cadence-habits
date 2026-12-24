import { useState } from 'react';
import { isNativeRuntime } from './lib/releases';
import { CadenceWorkspace } from './components/CadenceWorkspace';
import { ShowcaseView } from './components/ShowcaseView';

export function App() {
  const native = isNativeRuntime();
  const [mode, setMode] = useState<'showcase' | 'app'>(native ? 'app' : 'showcase');

  if (mode === 'app') {
    return (
      <CadenceWorkspace
        onBackToShowcase={native ? undefined : () => setMode('showcase')}
      />
    );
  }

  return (
    <ShowcaseView
      onOpenFullApp={() => {
        window.scrollTo({ top: 0, behavior: 'auto' });
        setMode('app');
      }}
    />
  );
}

export default App;
