import type {CSSProperties,ReactNode} from 'react';

// Scope the existing AuthFrame foreground variable to the reviewer screens.
export default function ReviewerLayout({children}:{children:ReactNode}){
  return <div style={{'--fg':'var(--text, #1a1a1a)'} as CSSProperties}>{children}</div>;
}
