import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export function UsersPage() {
  return (
    <div className="flex-1">
      <main className="mx-auto w-full max-w-[1200px] flex-1 p-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-semibold">کاربران</CardTitle>
            <CardDescription>مدیریت کاربران سامانه</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              این بخش به‌زودی در دسترس قرار می‌گیرد.
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
