"use client";
import { HomeScreen } from "@/components/home";
import { useProfile } from "@/components/hooks";
import { Loading } from "@/components/ui";

export default function Me() {
  const profile = useProfile();
  return profile ? <HomeScreen profile={profile} /> : <Loading>Loading your gifts</Loading>;
}
