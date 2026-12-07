import { Link } from "@tanstack/react-router";
export function Logo({ to = "/" as "/" | "/app" }) {
  return <Link to={to} className="font-display text-2xl font-semibold tracking-[0.2em]">LOTA<span className="text-primary">.</span></Link>;
}
