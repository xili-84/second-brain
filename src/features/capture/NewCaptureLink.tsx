import { Link, useLocation, type LinkProps } from 'react-router-dom';

import { useNewCapture } from './newCaptureContext';

/**
 * Opens /capture, or, when that page is already showing the saved state, the same fresh empty
 * form as "Capture another". An unsaved draft on /capture is left alone.
 */
export function NewCaptureLink({ children, onClick, ...props }: Omit<LinkProps, 'to'>) {
  const { pathname } = useLocation();
  const newCapture = useNewCapture();

  return (
    <Link
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented || pathname !== '/capture') {
          return;
        }
        // The router ignores a link to the current path, so reset the mounted page instead.
        event.preventDefault();
        newCapture?.openFreshCapture();
      }}
      to="/capture"
    >
      {children}
    </Link>
  );
}
