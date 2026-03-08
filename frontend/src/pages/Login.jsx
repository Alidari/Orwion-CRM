import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Loader2, LogIn, Server, ShieldCheck, Headphones, AlertCircle } from 'lucide-react';

const LOGO_URL = "https://customer-assets.emergentagent.com/job_orwion-manage/artifacts/mvxog26z_750x300beyaz.png";
const BG_IMAGE = "https://images.unsplash.com/photo-1558494949-ef010cbdcc31";

export function Login() {
    const navigate = useNavigate();
    const { login } = useAuth();
    const [searchParams] = useSearchParams();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [bannerMsg, setBannerMsg] = useState('');

    useEffect(() => {
        if (searchParams.get('reason') === 'demo_deleted') {
            setBannerMsg('Demo hesabınız yönetici tarafından silindi. Lütfen tekrar giriş yapmayın veya Orwion ile iletişime geçin.');
        }
    }, []);  // eslint-disable-line react-hooks/exhaustive-deps

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            await login(email, password);
            navigate('/dashboard');
        } catch (err) {
            const code = err.response?.data?.message?.code || err.response?.data?.code;
            if (code === 'DEMO_EXPIRED') {
                navigate('/demo-expired');
                return;
            }
            const msg = err.response?.data?.message;
            setError(typeof msg === 'string' ? msg : msg?.message || 'Giriş yapılırken bir hata oluştu');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex">
            {/* Left Side - Image */}
            <div className="hidden lg:flex lg:w-1/2 relative" style={{ backgroundColor: '#1B3A57' }}>
                <div className="absolute inset-0 flex flex-col items-center justify-center p-12">
                    <img src={LOGO_URL} alt="Orwion" className="h-32 w-auto mb-12" />
                    <h1 className="font-heading text-4xl font-bold mb-4 text-white text-center">
                        İş Yönetim Portalı
                    </h1>
                    <p className="text-lg text-white/80 mb-10 max-w-md text-center">
                        Varlık takibi, servis yönetimi ve teklif sistemini tek platformda yönetin.
                    </p>
                    <div className="space-y-4 w-full max-w-sm">
                        <div className="flex items-center gap-4 text-white/90 bg-white/10 rounded-xl p-4">
                            <div className="w-12 h-12 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#66a345' }}>
                                <Server className="w-6 h-6" />
                            </div>
                            <span className="font-medium">Varlık & Garanti Yönetimi</span>
                        </div>
                        <div className="flex items-center gap-4 text-white/90 bg-white/10 rounded-xl p-4">
                            <div className="w-12 h-12 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#66a345' }}>
                                <Headphones className="w-6 h-6" />
                            </div>
                            <span className="font-medium">Teknik Servis Takibi</span>
                        </div>
                        <div className="flex items-center gap-4 text-white/90 bg-white/10 rounded-xl p-4">
                            <div className="w-12 h-12 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#66a345' }}>
                                <ShieldCheck className="w-6 h-6" />
                            </div>
                            <span className="font-medium">Siber Güvenlik İzleme</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Right Side - Form */}
            <div className="flex-1 flex items-center justify-center p-6 bg-slate-50">
                <Card className="w-full max-w-md shadow-lg border-0">
                    <CardHeader className="text-center pb-2">
                        <div className="lg:hidden mb-8 flex justify-center">
                            <img src={LOGO_URL} alt="Orwion" className="h-20" />
                        </div>
                        <CardTitle className="font-heading text-2xl text-slate-800">Hoş Geldiniz</CardTitle>
                        <CardDescription className="text-slate-500">
                            Devam etmek için giriş yapın
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-4">
                        <form onSubmit={handleSubmit} className="space-y-5">
                            {bannerMsg && (
                                <Alert className="bg-amber-50 border-amber-200">
                                    <AlertCircle className="h-4 w-4 text-amber-600" />
                                    <AlertDescription className="text-amber-700 text-sm">{bannerMsg}</AlertDescription>
                                </Alert>
                            )}
                            {error && (
                                <Alert variant="destructive">
                                    <AlertDescription>{error}</AlertDescription>
                                </Alert>
                            )}

                            <div className="space-y-2">
                                <Label htmlFor="email" className="text-slate-700">E-posta</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="ornek@sirket.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                    data-testid="login-email-input"
                                    className="h-11"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="password" className="text-slate-700">Şifre</Label>
                                <Input
                                    id="password"
                                    type="password"
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                    data-testid="login-password-input"
                                    className="h-11"
                                />
                            </div>

                            <Button
                                type="submit"
                                className="w-full h-11 bg-orwion-green hover:bg-orwion-green-hover text-white font-medium"
                                disabled={loading}
                                data-testid="login-submit-btn"
                            >
                                {loading ? (
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                ) : (
                                    <LogIn className="w-4 h-4 mr-2" />
                                )}
                                Giriş Yap
                            </Button>

                            <div className="text-center pt-2 border-t border-slate-100 mt-6 space-y-2">
                                <p className="text-sm text-slate-500">Otel misafiri misiniz?</p>
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="w-full border-orwion-green text-orwion-green hover:bg-orwion-green hover:text-white"
                                    onClick={() => navigate('/guest/login')}
                                >
                                    Misafir Girişi
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

export default Login;
