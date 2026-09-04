import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export function DashboardPage() {
  return (
    <div className="flex-1">
      <main className="mx-auto w-full max-w-[1200px] flex-1 p-4 md:p-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-semibold">داشبورد</CardTitle>
            <CardDescription>محتوای داشبورد به‌زودی اضافه می‌شود.</CardDescription>
          </CardHeader>
          <CardContent />
        </Card>
      </main>
    </div>
  )
}
