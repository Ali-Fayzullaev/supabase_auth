import Link from "next/link";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav className="flex justify-between items-center py-6">
          <h1 className="text-2xl font-bold text-blue-600">MyApp</h1>
          <div className="space-x-4">
            <Link href="/login" className="text-gray-700 hover:text-gray-900">
              Вход
            </Link>
            <Link
              href="/signup-otp"
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              Регистрация
            </Link>
          </div>
        </nav>

        <main className="py-20 text-center">
          <h1 className="text-5xl font-bold text-gray-900 mb-6">
            Демо авторизации с Supabase
          </h1>
          <p className="text-xl text-gray-600 mb-10 max-w-2xl mx-auto">
            Полная система регистрации и входа с подтверждением email.
            Бесплатно, работает сразу.
          </p>
          <div className="space-x-4">
            <Link
              href="/signup"
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-lg font-medium"
            >
              Начать бесплатно
            </Link>
            <Link
              href="/dashboard"
              className="px-6 py-3 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 text-lg font-medium"
            >
              В личный кабинет
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
