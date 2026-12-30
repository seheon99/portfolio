import { twcn } from "@/utilities";

export function TitleBlock({
  name,
  room,
  helpId,
}: {
  name: string;
  room: string;
  helpId: string;
}) {
  return (
    <dl className="grid grid-cols-[1.2fr_0.8fr_0.9fr_1.8fr] border-t-2 border-line bg-sheet pb-[env(safe-area-inset-bottom)] text-content sm:grid-cols-[1fr_0.7fr_0.7fr_1.4fr_2.6fr]">
      <Field label="도면명">
        <h1>{name}</h1>
      </Field>
      <Field label="축척">
        <span className="font-mono font-normal">1:100</span>
      </Field>
      <Field label="도면번호">
        <span className="font-mono font-normal">A-101</span>
      </Field>
      <Field label="현재 위치">
        <span role="status">{room}</span>
      </Field>
      <Field
        label="조작"
        className="col-span-full border-t border-l-0 sm:col-span-1 sm:border-t-0 sm:border-l"
      >
        <span id={helpId} className="font-normal">
          <span className="pointer-coarse:hidden">
            WASD 또는 방향키로 걷고, Enter나 E로 작품을 봅니다. 전시물은 가까이
            가면 열립니다. 바닥을 누르면 그 자리로 바로 이동합니다.
          </span>
          <span className="hidden pointer-coarse:inline">
            바닥을 누르면 그 자리로 바로 이동하고, 끌면 걷습니다.
          </span>
        </span>
      </Field>
    </dl>
  );
}

function Field({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={twcn(
        "min-w-0 border-l border-line px-3 py-1.5 first:border-l-0 sm:px-4 sm:py-2",
        className
      )}
    >
      <dt className="text-xs/5 text-content-soft">{label}</dt>
      <dd className="text-sm/5 font-bold break-keep">{children}</dd>
    </div>
  );
}
