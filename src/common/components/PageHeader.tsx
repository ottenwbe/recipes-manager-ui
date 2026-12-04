import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { TextContextComponent } from '../context/TextContextProvider';

interface PageHeaderProps {
    pageName: string;
}

export function PageHeader(props: PageHeaderProps) {
    return (<div style={{ textAlign: 'center' }} /*className={classes.header}*/>
            <Box sx={{ pt: 4 }}>
                <Typography variant="h4" color="text.primary">{props.pageName}</Typography>
                <Typography variant="h6" color="text.secondary"><TextContextComponent value='pageHeaderSub'/></Typography>
            </Box>
    </div>);
}
