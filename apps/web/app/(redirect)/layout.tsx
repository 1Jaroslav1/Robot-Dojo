import type { Metadata } from "next";
import { BareLayout } from "@/app/root-layout";

export const metadata: Metadata = {
  title: "Robot Dojo",
  description: "Learn robotics by experimenting with the robots you build. · Ucz się robotyki, eksperymentując z robotami, które budujesz.",
};

/** Root layout of the unprefixed URLs: they only pick a locale and redirect (DECISIONS E21). */
export default function Layout({ children }: LayoutProps<"/">) {
  return <BareLayout>{children}</BareLayout>;
}
