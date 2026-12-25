export function BlogCardSkeleton() {
  return (
    <div className="card-editorial overflow-hidden">
      <div className="aspect-[16/10] skeleton" />
      <div className="p-6 space-y-3">
        <div className="flex justify-between">
          <div className="h-5 w-20 rounded-full skeleton" />
          <div className="h-4 w-12 rounded-full skeleton" />
        </div>
        <div className="h-6 w-5/6 rounded-lg skeleton" />
        <div className="h-4 w-full rounded-lg skeleton" />
        <div className="h-4 w-2/3 rounded-lg skeleton" />
        <div className="pt-4 border-t border-border flex items-center gap-3">
          <div className="h-8 w-8 rounded-full skeleton" />
          <div className="space-y-1.5 flex-1">
            <div className="h-3 w-24 rounded skeleton" />
            <div className="h-2.5 w-16 rounded skeleton" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function FeaturedSkeleton() {
  return (
    <div className="card-editorial overflow-hidden grid grid-cols-1 lg:grid-cols-12">
      <div className="lg:col-span-7 min-h-[320px] skeleton" />
      <div className="lg:col-span-5 p-8 sm:p-10 space-y-4 flex flex-col justify-between">
        <div className="space-y-4">
          <div className="h-5 w-24 rounded-full skeleton" />
          <div className="h-9 w-full rounded-lg skeleton" />
          <div className="h-9 w-4/5 rounded-lg skeleton" />
          <div className="h-4 w-full rounded skeleton" />
          <div className="h-4 w-5/6 rounded skeleton" />
        </div>
        <div className="pt-6 border-t border-border flex items-center gap-3">
          <div className="h-10 w-10 rounded-full skeleton" />
          <div className="space-y-1.5">
            <div className="h-3.5 w-28 rounded skeleton" />
            <div className="h-3 w-16 rounded skeleton" />
          </div>
        </div>
      </div>
    </div>
  );
}
