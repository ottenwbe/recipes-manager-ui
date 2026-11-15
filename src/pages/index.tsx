import { Suspense, lazy } from 'react';
import { TextContextProvider } from '@context/TextContextProvider';
import { CssBaseline, CircularProgress, Box, Typography } from '@mui/material';

const App = lazy(() => import('@components/App'));

function LoadingFallback() {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
      <CircularProgress size={60} />
      <Typography variant="h6" sx={{ mt: 2 }}>Loading...</Typography>
    </Box>
  );
}

export default function Home() {
  return (
    <TextContextProvider>
      <CssBaseline />
      <Suspense fallback={<LoadingFallback />}>
        <App />
      </Suspense>
    </TextContextProvider>
  );
}
