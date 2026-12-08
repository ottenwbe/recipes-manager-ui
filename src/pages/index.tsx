import { Fragment, Suspense, lazy, useEffect, useState } from 'react';
import { TextContextProvider } from '@context/TextContextProvider';
import { CssBaseline } from '@mui/material';

const DynamicApp = lazy(() => import('@components/App'));

export default function Home(): React.JSX.Element {
  // Prevent flash of wrong theme
  const [noTransition, setNoTransition] = useState(true);
  
  useEffect(() => {
    // Remove no-transition class after initial paint
    const timer = setTimeout(() => setNoTransition(false), 100);
    return () => clearTimeout(timer);
  }, []);
  
  return (
    <Fragment>
      <TextContextProvider>
        <HomeLayout noTransition={noTransition} />
      </TextContextProvider>
    </Fragment>
  )
}

function HomeLayout({ noTransition }: { noTransition: boolean }): React.JSX.Element {
  
  return (
    <Fragment>
      <CssBaseline />
      <Suspense fallback={<div style={{ textAlign: 'center' }}>Loading...</div>}>
        <div className={noTransition ? 'no-transition' : ''}>
          <DynamicApp />
        </div>
      </Suspense>
    </Fragment>
  )
}
