import { Button } from '@mui/material';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';

interface RecipeUpdateDialogProps {
    open: boolean;
    submitSuccess: boolean;
    submitting: boolean;
    onClose: () => void;
}

export function RecipeUpdateDialog(props: RecipeUpdateDialogProps) {

    const renderDialogText = (): string => {
        if (props.submitting) {
            return "Wait until the new Recipe has been submitted!";
        } else if (!props.submitting && props.submitSuccess) {
            return "Recipe has been added successfully!";
        }
        return "Error during submission! Title of recipe might be in use!";
    }

    return (
        <div>
            <Dialog
                open={props.open}
                aria-labelledby="upload-dialog-title"
                aria-describedby="alert-dialog-description"
            >
                <DialogTitle id="upload-dialog-title">{"Adding New Recipe"}</DialogTitle>
                <DialogContent>
                    {props.submitting && <CircularProgress />}
                    <DialogContentText id="upload-dialog-description">
                        {renderDialogText()}
                    </DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button onClick={props.onClose} color="primary" disabled={!props.submitSuccess}>
                        Ok
                    </Button>
                    <Button onClick={props.onClose} color="primary" disabled={props.submitting}>
                        Cancel
                    </Button>
                </DialogActions>
            </Dialog>
        </div>
    );
}
