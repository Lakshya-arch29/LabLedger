import type { VerifiedSession } from '../../types/auth'
import type { StudentProfile } from '../../data/student'
import ProfileCard from '../ProfileCard'

export default function ProfileSection({ profile, session }: { profile: StudentProfile; session: VerifiedSession }) {
  return (
    <ProfileCard
      name={profile.fullName}
      initials={profile.initials}
      idLine={profile.rollNo}
      tag={profile.batch}
      badge="Verified student"
      fields={[
        { label: 'Full name', value: profile.fullName },
        { label: 'Roll No.', value: profile.rollNo, mono: true },
        { label: 'Semester', value: `Semester ${profile.semester}` },
        { label: 'Department', value: profile.department },
        { label: 'Division', value: `Division ${profile.division}`, note: `Batch ${profile.batch}` },
        { label: 'Phone', value: profile.phone, mono: true },
        { label: 'Email', value: profile.email },
        { label: 'Login ID', value: session.identifier, mono: true, note: 'Used for verification' },
      ]}
    />
  )
}
