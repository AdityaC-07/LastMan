export function LoadingGrid() { return <div className="match-grid">{[1, 2, 3].map((i) => <div key={i} className="skeleton" />)}</div>; }
export function EmptyState({ title = 'No games found', children }) { return <div className="empty"><strong>{title}</strong><p>{children || 'Try a different filter or check back soon.'}</p></div>; }
export function Alert({ children }) { return children ? <div className="alert" role="alert">{children}</div> : null; }
export function Footer() { return <footer className="footer"><div className="container">LastMan · Find your people. Fill the game. Play more.</div></footer>; }
