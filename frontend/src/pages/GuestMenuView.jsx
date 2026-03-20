import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import {
    ArrowLeft,
    Utensils,
    Clock,
    RefreshCw
} from 'lucide-react';
import api from '../lib/api';

const CATEGORIES = [
    { id: 'starter', name: 'Başlangıç', emoji: '🥗' },
    { id: 'main', name: 'Ana Yemek', emoji: '🍽️' },
    { id: 'dessert', name: 'Tatlı', emoji: '🍰' },
    { id: 'drink', name: 'İçecek', emoji: '🥤' },
];

export function GuestMenuView() {
    const navigate = useNavigate();
    const [restaurants, setRestaurants] = useState([]);
    const [selectedRestaurant, setSelectedRestaurant] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchRestaurants();
    }, []);

    const fetchRestaurants = async () => {
        try {
            setLoading(true);
            const res = await api.get('/restaurants');
            setRestaurants(res.data);
            if (res.data.length > 0) {
                setSelectedRestaurant(res.data[0]);
            }
        } catch (err) {
            console.error('Restoranlar yüklenemedi:', err);
        } finally {
            setLoading(false);
        }
    };

    const getCategoryItems = (category) => {
        if (!selectedRestaurant?.menuItems) return [];
        return selectedRestaurant.menuItems.filter(item => item.category === category);
    };

    return (
        <div className="min-h-screen bg-slate-50 pb-20">
            {/* Header */}
            <div className="bg-gradient-to-br from-blue-600 to-indigo-700 text-white p-6 pt-10 pb-16 relative overflow-hidden">
                <div className="relative z-10">
                    <Button
                        variant="ghost"
                        onClick={() => navigate('/guest/dashboard')}
                        className="text-white/80 hover:text-white hover:bg-white/10 mb-3 -ml-2"
                    >
                        <ArrowLeft className="w-4 h-4 mr-2" /> Geri Dön
                    </Button>
                    <h1 className="text-2xl font-bold">Restoran & Menü</h1>
                    <p className="text-white/70 text-sm mt-1">Restoranlarımızın menülerini keşfedin</p>
                </div>
                <Utensils className="absolute -bottom-4 -right-4 w-32 h-32 text-white/10 rotate-12" />
            </div>

            {/* Content */}
            <div className="px-4 -mt-8 relative z-10 space-y-5">
                {loading ? (
                    <div className="flex justify-center py-16">
                        <RefreshCw className="w-8 h-8 animate-spin text-blue-500" />
                    </div>
                ) : restaurants.length === 0 ? (
                    <Card className="border-0 shadow-md">
                        <CardContent className="p-8 text-center">
                            <Utensils className="w-12 h-12 mx-auto text-slate-300 mb-3" />
                            <p className="text-slate-500">Henüz menü eklenmemiş.</p>
                        </CardContent>
                    </Card>
                ) : (
                    <>
                        {/* Restaurant Tabs */}
                        <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1 scrollbar-hide">
                            {restaurants.map((restaurant) => (
                                <button
                                    key={restaurant.id}
                                    onClick={() => setSelectedRestaurant(restaurant)}
                                    className={`flex-shrink-0 px-5 py-3 rounded-2xl font-semibold text-sm transition-all shadow-sm ${
                                        selectedRestaurant?.id === restaurant.id
                                            ? 'bg-white text-blue-700 shadow-md scale-105'
                                            : 'bg-white/60 text-slate-600 hover:bg-white/80'
                                    }`}
                                >
                                    <Utensils className="w-4 h-4 inline mr-2" />
                                    {restaurant.name}
                                </button>
                            ))}
                        </div>

                        {/* Menu Categories */}
                        {selectedRestaurant && (
                            <div className="space-y-6">
                                {CATEGORIES.map((category) => {
                                    const items = getCategoryItems(category.id);
                                    if (items.length === 0) return null;
                                    return (
                                        <div key={category.id}>
                                            <h2 className="text-lg font-bold text-slate-700 mb-3 flex items-center gap-2">
                                                <span className="text-xl">{category.emoji}</span>
                                                {category.name}
                                                <Badge variant="outline" className="ml-auto text-slate-400 font-normal">
                                                    {items.length} çeşit
                                                </Badge>
                                            </h2>
                                            <div className="space-y-3">
                                                {items.map((item) => (
                                                    <Card key={item.id} className="border-0 shadow-sm overflow-hidden">
                                                        <CardContent className="p-0">
                                                            <div className="flex items-center">
                                                                {item.imageUrl ? (
                                                                    <img
                                                                        src={item.imageUrl}
                                                                        alt={item.name}
                                                                        className="w-20 h-20 object-cover flex-shrink-0"
                                                                    />
                                                                ) : (
                                                                    <div className="w-20 h-20 bg-slate-100 flex items-center justify-center flex-shrink-0">
                                                                        <Utensils className="w-8 h-8 text-slate-300" />
                                                                    </div>
                                                                )}
                                                                <div className="flex-1 p-4 min-w-0">
                                                                    <h3 className="font-semibold text-slate-800 truncate">{item.name}</h3>
                                                                    {item.description && (
                                                                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{item.description}</p>
                                                                    )}
                                                                </div>
                                                                {item.price > 0 && (
                                                                    <div className="pr-4 text-right flex-shrink-0">
                                                                        <span className="text-lg font-bold text-blue-600">{item.price}</span>
                                                                        <span className="text-xs text-slate-400 block">TL</span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </CardContent>
                                                    </Card>
                                                ))}
                                            </div>
                                        </div>
                                    );
                                })}

                                {/* If no items at all */}
                                {CATEGORIES.every(c => getCategoryItems(c.id).length === 0) && (
                                    <Card className="border-0 shadow-sm">
                                        <CardContent className="p-8 text-center">
                                            <Utensils className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                                            <p className="text-slate-500 text-sm">Bu restoran için henüz menü eklenmemiş.</p>
                                        </CardContent>
                                    </Card>
                                )}
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}

export default GuestMenuView;
