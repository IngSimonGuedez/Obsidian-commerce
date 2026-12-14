import React from "react";

export default function StorefrontRouteTemplate({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="motion-route-fade">{children}</div>;
}
