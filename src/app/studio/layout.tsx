/**
 * The Studio needs the whole viewport. The site's fixed header and its 93px
 * top offset are part of the root layout and cannot be removed from here, so
 * this layer sits over them instead.
 */
export default function StudioLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="fixed inset-0 z-[9999] overflow-hidden bg-white">
      {children}
    </div>
  );
}
