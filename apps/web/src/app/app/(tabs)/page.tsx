"use client";
import Link from "next/link";
import { Balance } from "@/components/balance";
import { GiftList, Waiting } from "@/components/gifts";
import { useProfile } from "@/components/hooks";
import { Icon } from "@/components/icons";
import { Menu, MenuRow } from "@/components/rows";
import { Toy } from "@/components/toy";
import { Loading } from "@/components/ui";
import type { Profile } from "@/lib/account";

/** What needs attention first, then the balance and the two things people come here to do. */
export default function Home() {
  const profile = useProfile();
  if (!profile) return <Loading>Loading</Loading>;
  const recent = [...new Set(profile.gifts.map((g) => g.id))].slice(0, 3);
  return (
    <div className="tab two">
      <h1>{profile.handle ? `Hi, @${profile.handle}` : "Hi there"}</h1>
      <div className="column">
        {profile.handle && <Waiting />}
        <Balance />
        <div className="tiles">
          <Link href="/app/create" className="tile main">
            <Icon name="gift" size={34} />
            Wrap a gift
            <Toy name="gift" />
          </Link>
          <Link href="/app/handle" className="tile">
            <Icon name="at" size={34} />
            Receive a gift
            <Toy name="jump" />
          </Link>
        </div>
      </div>
      <div className="column">
        <FirstSteps profile={profile} />
        {recent.length > 0 && (
          <section className="panel">
            <div className="panel-top">
              <h2>Recent gifts</h2>
              <Link href="/app/gifts" className="text-link">
                See all
              </Link>
            </div>
            <GiftList gifts={profile.gifts.filter((g) => recent.includes(g.id))} />
          </section>
        )}
      </div>
    </div>
  );
}

/** Shows what is left to set up, and disappears when everything is done. */
function FirstSteps({ profile }: { profile: Profile }) {
  const hasHandle = profile.handle !== null;
  const hasGift = profile.gifts.length > 0;
  const isSafe = Boolean(profile.isEmail || profile.isBackedUp);
  if (hasHandle && hasGift && isSafe) return null;
  return (
    <Menu title="Start here">
      {!hasHandle && <MenuRow href="/app/handle" icon="at" name="Pick your @handle" note="Friends use it to send you gifts" />}
      {!hasGift && <MenuRow href="/app/create" icon="gift" name="Wrap your first gift" note="It takes about a minute" />}
      {!isSafe && <MenuRow href="/app/account/recovery" icon="lock" name="Save your account" note="It is only in this browser now" />}
    </Menu>
  );
}
