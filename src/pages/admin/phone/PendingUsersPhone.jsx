// pages/admin/phone/PendingUsersPhone.jsx — sign-ups waiting for approval.
import { usePendingUsers } from "../../../features/admin/usePendingUsers";
import { Button, Pill } from "../../../ui";
import { Banner, Empty, Item, List, Loading, Note } from "./parts";

const day = (u) => u.created_at?.toDate?.()?.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

export default function PendingUsersPhone() {
  const { users, loading, msg, setMsg, approve, reject, retryEmail } = usePendingUsers();
  return (
    <>
      <Note>People who signed up and are waiting. Once approved they can sign in, and get an email.</Note>
      <Banner msg={msg} onClose={() => setMsg(null)} onAction={retryEmail} />
      {loading ? <Loading /> : users.length === 0 ? <Empty>No one is waiting.</Empty> : (
        <List>
          {users.map((u) => (
            <Item key={u.id} title={u.name || u.email}
                  tag={<Pill>{u.provider || "email"}</Pill>}
                  lines={[u.name && u.email, u.reason && `“${u.reason}”`, day(u) && `Signed up ${day(u)}`]}
                  actions={<>
                    <Button size="sm" onClick={() => approve(u)}>Approve</Button>
                    <Button size="sm" variant="ghost" className="sb-down" onClick={() => reject(u)}>Reject</Button>
                  </>} />
          ))}
        </List>
      )}
    </>
  );
}
