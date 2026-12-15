interface Props {
  problems: string[];
  approved: boolean;
  onApprove: () => void;
}

/** One-person sign-off. Blocked until the plan has no problems. */
export function PlanApproveBar({ problems, approved, onApprove }: Props) {
  return (
    <div className="card stack approve-bar" aria-label="Sign-off">
      {approved ? (
        <p className="tone-good" role="status">Approved. The plan is now locked.</p>
      ) : (
        <>
          <p className="muted">Nothing launches until a person approves. Spend is capped at the approved budget plus 5%.</p>
          {problems.length > 0 && <p className="error" role="alert">Fix {problems.length === 1 ? "this" : "these"} before approving: {problems.join(" ")}</p>}
          <div className="actions"><button className="Button-uic" disabled={problems.length > 0} onClick={onApprove}>Approve plan</button></div>
        </>
      )}
    </div>
  );
}
