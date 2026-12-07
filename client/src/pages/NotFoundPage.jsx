import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="page">
      <main className="page-body">
        <div className="shell">
          <EmptyState
            title="This page does not exist."
            hint="The address may be mistyped, or the page was retired."
            action={
              <Link to="/" className="btn">
                Back to the categories
              </Link>
            }
          />
        </div>
      </main>
    </div>
  );
}
