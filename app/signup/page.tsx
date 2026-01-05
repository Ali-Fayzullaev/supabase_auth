// app/signup-otp/page.tsx 
'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function SignUpOtpPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState<'email' | 'password'>('email')

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    // Простая валидация email
    if (!email.includes('@')) {
      setMessage('Введите правильный email')
      setLoading(false)
      return
    }

    // Сохраняем email в sessionStorage
    sessionStorage.setItem('signup_email', email)
    
    // Отправляем OTP
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
      }
    })

    if (error) {
      if (error.message.includes('seconds')) {
        setMessage('Слишком много запросов. Подождите минуту.')
      } else {
        setMessage(`Ошибка: ${error.message}`)
      }
    } else {
      setMessage('✅ Код отправлен! Проверьте email.')
      setStep('password')
    }
    
    setLoading(false)
  }

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (password !== confirmPassword) {
      setMessage('Пароли не совпадают')
      return
    }
    
    if (password.length < 6) {
      setMessage('Пароль должен быть минимум 6 символов')
      return
    }
    
    setLoading(true)
    
    // Сохраняем пароль для следующего шага
    const email = sessionStorage.getItem('signup_email') || ''
    sessionStorage.setItem(`temp_pass_${email}`, password)
    
    // Перенаправляем на страницу ввода кода
    router.push(`/verify-email?email=${encodeURIComponent(email)}&flow=signin`);
  }

  if (step === 'email') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-lg shadow">
          <h2 className="text-3xl font-bold text-center">Регистрация</h2>
          <p className="text-gray-600 text-center">Шаг 1 из 2: Введите email</p>
          
          <form onSubmit={handleEmailSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="you@example.com"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
            >
              {loading ? 'Отправка кода...' : 'Получить код подтверждения'}
            </button>
          </form>

          {message && (
            <div className={`p-4 rounded ${message.includes('✅') ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
              {message}
            </div>
          )}

          <div className="text-center">
            <Link href="/login" className="text-blue-600 hover:text-blue-500">
              Уже есть аккаунт? Войти
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-lg shadow">
        <h2 className="text-3xl font-bold text-center">Регистрация</h2>
        <p className="text-gray-600 text-center">Шаг 2 из 2: Придумайте пароль</p>
        
        <form onSubmit={handlePasswordSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Пароль
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="Минимум 6 символов"
              minLength={6}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Подтвердите пароль
            </label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="Повторите пароль"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
          >
            {loading ? 'Сохранение...' : 'Продолжить'}
          </button>
        </form>

        {message && (
          <div className={`p-4 rounded ${message.includes('✅') ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
            {message}
          </div>
        )}

        <div className="text-center">
          <button
            onClick={() => setStep('email')}
            className="text-blue-600 hover:text-blue-500"
          >
            ← Вернуться к вводу email
          </button>
        </div>
      </div>
    </div>
  )
}