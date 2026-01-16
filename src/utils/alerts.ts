import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';

const MySwal = withReactContent(Swal);

export const showSuccessAlert = (message: string) => {
  return MySwal.fire({
    icon: 'success',
    title: 'Success!',
    text: message,
    confirmButtonColor: '#10b981',
  });
};

export const showErrorAlert = (message: string) => {
  return MySwal.fire({
    icon: 'error',
    title: 'Error!',
    text: message,
    confirmButtonColor: '#ef4444',
  });
};

export const showWarningAlert = (message: string) => {
  return MySwal.fire({
    icon: 'warning',
    title: 'Warning!',
    text: message,
    confirmButtonColor: '#f59e0b',
  });
};

export const showConfirmDialog = (title: string, text: string) => {
  return MySwal.fire({
    title,
    text,
    icon: 'question',
    showCancelButton: true,
    confirmButtonColor: '#3b82f6',
    cancelButtonColor: '#6b7280',
    confirmButtonText: 'Yes',
    cancelButtonText: 'Cancel',
  });
};

export const showDeleteConfirm = (itemName: string) => {
  return MySwal.fire({
    title: 'Are you sure?',
    text: `You are about to delete "${itemName}". This action cannot be undone!`,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#ef4444',
    cancelButtonColor: '#6b7280',
    confirmButtonText: 'Yes, delete it!',
    cancelButtonText: 'Cancel',
  });
};
