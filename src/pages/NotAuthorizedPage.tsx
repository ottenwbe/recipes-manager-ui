import { Box, Typography, Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../common/components/PageHeader';

export function NotAuthorizedPage() {
  const navigate = useNavigate();

  return (
    <Box sx={{ padding: 4, textAlign: 'center' }}>
      <PageHeader pageName="Not Authorized" />
      <Typography variant="h5" gutterBottom>
        You are not authorized to access this page.
      </Typography>
      <Typography variant="body1" sx={{ mb: 2 }}>
        Please log in to continue.
      </Typography>
      <Button 
        variant="contained" 
        color="primary"
        onClick={() => navigate('/login')}
      >
        Sign In
      </Button>
    </Box>
  );
}

export default NotAuthorizedPage;
