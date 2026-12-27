type ProfilePageProps = {
  displayName?: string
  email: string
  createdAt: string
  emailVerified: boolean
  habitCount: number
  checkinCount: number
}

function ProfilePage({ displayName, email, createdAt, emailVerified, habitCount, checkinCount }: ProfilePageProps) {
  const name = displayName?.trim() || 'Your space'
  const initials = name === 'Your space'
    ? '✳'
    : name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  const memberSince = new Date(createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  return (
    <section className="profile-page" aria-labelledby="profile-title">
      <header className="profile-welcome">
        <div className="profile-avatar" aria-hidden="true">{initials}</div>
        <div>
          <p className="dashboard-kicker">YOUR LITTLE WINS SPACE</p>
          <h2 id="profile-title">Hello, {name.split(/\s+/)[0]}<span>.</span></h2>
          <p>Your progress belongs to you. Here are your account details.</p>
        </div>
      </header>

      <div className="profile-stat-strip" aria-label="Your habit activity">
        <div><strong>{habitCount}</strong><span>active {habitCount === 1 ? 'habit' : 'habits'}</span></div>
        <div><strong>{checkinCount}</strong><span>check-ins so far</span></div>
        <div><strong>{memberSince}</strong><span>member since</span></div>
      </div>

      <section className="profile-details" aria-labelledby="profile-details-title">
        <div className="profile-section-heading">
          <div><span className="dashboard-kicker">ACCOUNT</span><h3 id="profile-details-title">Your details</h3></div>
          <span className={`verification-state${emailVerified ? ' verified' : ''}`}><i />{emailVerified ? 'Email verified' : 'Email not verified'}</span>
        </div>
        <dl className="profile-detail-list">
          <div><dt>Full name</dt><dd>{displayName?.trim() || 'Not added'}</dd></div>
          <div><dt>Email address</dt><dd>{email || 'Not available'}</dd></div>
          <div><dt>Account created</dt><dd>{new Date(createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</dd></div>
        </dl>
      </section>

      <p className="profile-kind-note"><span>✦</span> Keep building a life that feels like yours, one small habit at a time.</p>
    </section>
  )
}

export default ProfilePage
