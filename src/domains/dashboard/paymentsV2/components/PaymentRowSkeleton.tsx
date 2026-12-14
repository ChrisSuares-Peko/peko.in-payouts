export const PaymentRowSkeleton = () => (
    <div
        className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3.5"
        aria-hidden="true"
    >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center">
            <div className="h-[26px] w-[26px] shrink-0 animate-pulse rounded bg-slate-200 motion-reduce:animate-none" />
        </span>
        <div className="h-3.5 w-40 animate-pulse rounded bg-slate-200 motion-reduce:animate-none" />
    </div>
);

export default PaymentRowSkeleton;
