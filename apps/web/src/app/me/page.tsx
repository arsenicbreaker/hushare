"use client";
import { HomeScreen } from "@/components/home";
import { useProfile } from "@/components/hooks";

export default function Me() {
  const profile = useProfile();
  return profile ? <HomeScreen profile={profile} /> : <p>Loading your gifts…</p>;
}
