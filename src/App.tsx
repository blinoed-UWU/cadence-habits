import { useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { isEmbeddedPreview, isNativeRuntime } from './lib/releases';
import { EASE_OUT_CALM } from './lib/motion';
import { CadenceWorkspace } from './components/CadenceWorkspace';
import { ShowcaseView } from './components/ShowcaseView';

export function App() {
  const native = isNativeRuntime();
  const embedded = isEmbeddedPreview();
  const [mode, setMode] = useState<'showcase' | 'app'>(native ? 'app' : 'showcase');

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        {mode === 'app' ? (
          <motion.div
            key="app-mode"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: EASE_OUT_CALM }}
          >
            <CadenceWorkspace
              embedded={embedded}
              onBackToShowcase={native || embedded ? undefined : () => setMode('showcase')}
              layoutScope="full"
            />
          </motion.div>
        ) : (
          <motion.div
            key="showcase-mode"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: EASE_OUT_CALM }}
          >
            <ShowcaseView
              onOpenFullApp={() => {
                window.scrollTo({ top: 0, behavior: 'auto' });
                setMode('app');
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}

export default App;
