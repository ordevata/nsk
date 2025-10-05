import { useEffect } from "react";
import { useParams, Link, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { LayoutDashboard, FileText, Megaphone, Settings, Search, BarChart3, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import AdminDashboard from "@/pages/AdminDashboard";
import AdminArticles from "@/pages/AdminArticles";
import AdminAds from "@/pages/AdminAds";
import AdminSettings from "@/pages/AdminSettings";
import AdminSEO from "@/pages/AdminSEO";
import AdminAnalytics from "@/pages/AdminAnalytics";

const sectionComponents = {
  dashboard: AdminDashboard,
  articles: AdminArticles,
  ads: AdminAds,
  analytics: AdminAnalytics,
  settings: AdminSettings,
  seo: AdminSEO,
};

const sectionTitles = {
  dashboard: "Главная панель",
  articles: "Статьи",
  ads: "Управление рекламой",
  analytics: "Аналитика",
  settings: "Настройки",
  seo: "SEO & AI оптимизация",
};

export default function AdminLayout() {
  const { section = "dashboard" } = useParams<{ section?: string }>();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  // Check authentication
  const { data: authData, isLoading } = useQuery<{ isAuthenticated: boolean; needsPasswordSetup: boolean }>({
    queryKey: ['/api/auth/check'],
  });

  useEffect(() => {
    if (!isLoading && authData) {
      // Only redirect to login if not authenticated AND password is set
      if (!authData.isAuthenticated && !authData.needsPasswordSetup) {
        setLocation('/login');
      }
      // If password is not set, allow access without authentication
    }
  }, [authData, isLoading, setLocation]);

  const logoutMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Выход выполнен",
        description: "Вы успешно вышли из системы",
      });
      setLocation('/login');
    },
  });
  
  const SectionComponent = sectionComponents[section as keyof typeof sectionComponents] || AdminDashboard;
  const sectionTitle = sectionTitles[section as keyof typeof sectionTitles] || "Главная панель";

  const navigationItems = [
    { key: "dashboard", icon: LayoutDashboard, label: "Главная панель" },
    { key: "articles", icon: FileText, label: "Статьи" },
    { key: "ads", icon: Megaphone, label: "Управление рекламой" },
    { key: "analytics", icon: BarChart3, label: "Аналитика" },
    { key: "settings", icon: Settings, label: "Настройки" },
    { key: "seo", icon: Search, label: "SEO & AI оптимизация" },
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Загрузка...</div>
      </div>
    );
  }

  // Block access only if password is set AND user is not authenticated
  if (!authData?.isAuthenticated && !authData?.needsPasswordSetup) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className="w-64 bg-card border-r border-border min-h-screen sticky top-0">
        <div className="p-6 border-b border-border">
          <h2 className="text-xl font-bold flex items-center">
            <BarChart3 className="text-primary mr-2" />
            Админ-панель
          </h2>
        </div>
        
        <nav className="p-4">
          <ul className="space-y-1">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              const isActive = section === item.key;
              
              return (
                <li key={item.key}>
                  <Link href={`/admin/${item.key}`}>
                    <Button
                      variant={isActive ? "default" : "ghost"}
                      className={`w-full justify-start px-4 py-3 text-sm font-medium ${
                        isActive ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground hover:bg-muted"
                      }`}
                    >
                      <Icon className="mr-3 h-4 w-4" />
                      {item.label}
                    </Button>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        
        <div className="p-4 border-t border-border">
          <Button
            variant="ghost"
            className="w-full justify-start px-4 py-3 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted"
            onClick={() => logoutMutation.mutate()}
            disabled={logoutMutation.isPending}
            data-testid="button-logout"
          >
            <LogOut className="mr-3 h-4 w-4" />
            {logoutMutation.isPending ? "Выход..." : "Выйти"}
          </Button>
        </div>
      </aside>
      
      {/* Main Content */}
      <main className="flex-1">
        <SectionComponent />
      </main>
    </div>
  );
}
