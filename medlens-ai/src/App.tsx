/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileText, 
  Camera, 
  Upload, 
  ShieldCheck, 
  Activity, 
  Stethoscope, 
  AlertTriangle, 
  CheckCircle2, 
  ChevronLeft,
  Info,
  ArrowRight,
  MessageSquare,
  History,
  Heart,
  BookOpen,
  LogIn,
  LogOut,
  Clock,
  Sun,
  Moon,
  Settings,
  Save,
  X,
  LayoutGrid,
  List,
  Share2,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Search,
  AlertCircle,
  Image as ImageIcon,
  Sparkles,
  GitCompare,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  Check,
  Plus,
  Globe,
  RefreshCw,
  ArrowLeft,
  User as UserIcon
} from 'lucide-react';

import { analyzeMedicalReport, AnalysisResult } from './services/geminiService';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Legend as RechartsLegend
} from 'recharts';
import { 
  auth, 
  db, 
  googleProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged, 
  collection, 
  addDoc, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  serverTimestamp,
  User,
  updateProfile,
  doc,
  setDoc,
  getDoc,
  getDocFromServer,
  getDocFromCache,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail
} from './firebase';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [fileData, setFileData] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [history, setHistory] = useState<(AnalysisResult & { id: string; createdAt: any })[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'reset'>('login');
  const [findingsView, setFindingsView] = useState<'grid' | 'list'>('grid');
  
  // Auth Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [editName, setEditName] = useState('');
  const [editMedicalConditions, setEditMedicalConditions] = useState('');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisMessage, setAnalysisMessage] = useState('');
  const [expandedFinding, setExpandedFinding] = useState<number | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [visualSummary, setVisualSummary] = useState<string | null>(null);
  const [isGeneratingVisual, setIsGeneratingVisual] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [compareWith, setCompareWith] = useState<(AnalysisResult & { id: string; createdAt: any }) | null>(null);
  const [medicalConditions, setMedicalConditions] = useState('');
  const [showTrendDashboard, setShowTrendDashboard] = useState(false);
  const [showCommonChips, setShowCommonChips] = useState(false);
  const [showStatusTooltip, setShowStatusTooltip] = useState(false);
  const [selectedTrendLabels, setSelectedTrendLabels] = useState<string[]>([]);
  const [selectedTrendReports, setSelectedTrendReports] = useState<string[]>([]);
  const [language, setLanguage] = useState<'ar' | 'en'>('ar');

  useEffect(() => {
    async function testConnection() {
      try {
        // Use getDocFromServer to force a network request and test connection
        await getDocFromServer(doc(db, '_connection_test_', 'ping'));
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration. The client is offline.");
          setErrorMessage(language === 'ar' ? 'فشل الاتصال بقاعدة البيانات. يرجى التحقق من اتصال الإنترنت.' : 'Failed to connect to the database. Please check your internet connection.');
        }
        // Skip logging for other errors (like permission denied), as this is simply a connection test.
      }
    }
    testConnection();
  }, [language]);
  const [historySearchQuery, setHistorySearchQuery] = useState('');
  const [historyStatusFilter, setHistoryStatusFilter] = useState<'all' | 'normal' | 'warning' | 'critical'>('all');
  const [historyInteractionFilter, setHistoryInteractionFilter] = useState<'all' | 'drug-drug' | 'drug-food' | 'condition-drug'>('all');
  const [thresholds, setThresholds] = useState({
    warning: 20, // % deviation
    critical: 50  // % deviation
  });
  const [showSettings, setShowSettings] = useState(false);
  const [visibleFields, setVisibleFields] = useState({
    explanation: true,
    significance: true,
    implications: true
  });
  const [healthData, setHealthData] = useState({
    steps: '',
    heartRate: '',
    weight: '',
    bloodType: '',
    lastSync: ''
  });
  const [isEditingContext, setIsEditingContext] = useState(false);
  const [tempContext, setTempContext] = useState('');
  
  const reportRef = useRef<HTMLDivElement>(null);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') === 'dark' || 
        (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    return false;
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        setEditName(currentUser.displayName || '');
        try {
          // Try to get from server first, but fallback to cache if offline
          let userDoc;
          try {
            userDoc = await getDocFromServer(doc(db, 'users', currentUser.uid));
          } catch (e) {
            console.warn("Server fetch failed, trying cache:", e);
            userDoc = await getDocFromCache(doc(db, 'users', currentUser.uid));
          }

          if (userDoc.exists()) {
            const data = userDoc.data();
            if (data.medicalConditions) {
              setMedicalConditions(data.medicalConditions);
              setEditMedicalConditions(data.medicalConditions);
            }
          }
        } catch (err) {
          console.error("Error fetching user profile:", err);
        }
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (user) {
      const q = query(
        collection(db, `users/${user.uid}/history`),
        orderBy('createdAt', 'desc')
      );
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const historyData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as any;
        setHistory(historyData);
      });
      return () => unsubscribe();
    } else {
      setHistory([]);
    }
  }, [user]);

  const handleLogin = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      setShowAuthModal(false);
    } catch (error: any) {
      console.error("Login error:", error);
      const isAr = language === 'ar';
      setAuthError(
        error.code === 'auth/user-not-found' ? (isAr ? 'المستخدم غير موجود' : 'User not found') :
        error.code === 'auth/wrong-password' ? (isAr ? 'كلمة المرور خاطئة' : 'Wrong password') :
        error.code === 'auth/invalid-email' ? (isAr ? 'بريد إلكتروني غير صالح' : 'Invalid email') :
        (isAr ? 'فشل تسجيل الدخول. تأكد من البيانات' : 'Login failed. Check your credentials')
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignup = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(result.user, { displayName: name });
      await setDoc(doc(db, 'users', result.user.uid), {
        uid: result.user.uid,
        email: result.user.email,
        displayName: name,
        createdAt: serverTimestamp()
      });
      setShowAuthModal(false);
    } catch (error: any) {
      console.error("Signup error:", error);
      const isAr = language === 'ar';
      setAuthError(
        error.code === 'auth/email-already-in-use' ? (isAr ? 'البريد الإلكتروني مستخدم بالفعل' : 'Email already in use') :
        error.code === 'auth/weak-password' ? (isAr ? 'كلمة المرور ضعيفة جداً' : 'Password is too weak') :
        (isAr ? 'فشل إنشاء الحساب. تأكد من صحة البيانات' : 'Signup failed. Check your data')
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResetPassword = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      alert(language === 'ar' ? 'تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني' : 'Password reset link sent to your email');
      setAuthMode('login');
    } catch (error: any) {
      console.error("Reset error:", error);
      const isAr = language === 'ar';
      setAuthError(isAr ? 'فشل إرسال الرابط. تأكد من البريد الإلكتروني' : 'Failed to send reset link. Check your email');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const loggedUser = result.user;
      await setDoc(doc(db, 'users', loggedUser.uid), {
        uid: loggedUser.uid,
        email: loggedUser.email,
        displayName: loggedUser.displayName,
        photoURL: loggedUser.photoURL,
        lastLogin: serverTimestamp()
      }, { merge: true });
      setShowAuthModal(false);
    } catch (error: any) {
      console.error("Google Sign-In failed:", error);
      const isAr = language === 'ar';
      setAuthError(isAr ? 'فشل تسجيل الدخول عبر جوجل' : 'Google Sign-In failed');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleShare = async () => {
    if (!result) return;
    const shareText = `تحليل MedLens AI لتقرير طبي:\n${result.summary}\n\nافهم تقاريرك الطبية بسهولة مع MedLens AI.`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'MedLens AI Analysis',
          text: shareText,
          url: window.location.href,
        });
      } catch (err) {
        console.error('Error sharing:', err);
      }
    } else {
      await navigator.clipboard.writeText(shareText);
      alert('تم نسخ ملخص التحليل إلى الحافظة لمشاركته');
    }
  };

  const handleLogout = () => {
    signOut(auth);
    setShowProfile(false);
    setShowHistory(false);
  };

  const handleUpdateProfile = async () => {
    if (!user || !editName.trim()) return;
    setIsUpdatingProfile(true);
    try {
      await updateProfile(user, { displayName: editName });
      await setDoc(doc(db, 'users', user.uid), {
        displayName: editName,
        medicalConditions: editMedicalConditions
      }, { merge: true });
      // Refresh state
      setUser({ ...user, displayName: editName } as User);
      setMedicalConditions(editMedicalConditions);
      alert(language === 'ar' ? 'تم تحديث الملف الشخصي بنجاح' : 'Profile updated successfully');
    } catch (error) {
      console.error("Update failed:", error);
      alert(language === 'ar' ? 'فشل تحديث الملف الشخصي' : 'Failed to update profile');
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        setErrorMessage(language === 'ar' ? 'حجم الملف كبير جداً. يرجى اختيار ملف أقل من 10 ميجابايت.' : 'File size is too large. Please choose a file smaller than 10MB.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFileData(reader.result as string);
        setMimeType(file.type);
        setResult(null);
        setErrorMessage(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if (!fileData || isAnalyzing) return;
    setIsAnalyzing(true);
    setAnalysisProgress(0);
    setErrorMessage(null);
    setVisualSummary(null);

    const stepsMap: Record<string, { p: number; m: string }[]> = {
      ar: [
        { p: 10, m: 'جاري مسح المستند ضوئياً...' },
        { p: 25, m: 'جاري فك شفرة النصوص بدقة فائقة...' },
        { p: 40, m: 'جاري تحليل النتائج المخبرية...' },
        { p: 55, m: 'جاري البحث عن التداخلات الدوائية...' },
        { p: 70, m: 'جاري صياغة التوصيات الطبية...' },
        { p: 85, m: 'جاري التحقق من السياق الطبي...' },
        { p: 95, m: 'جاري تحضير التقرير النهائي...' },
      ],
      en: [
        { p: 10, m: 'Scanning document...' },
        { p: 25, m: 'Deciphering text with maximum precision...' },
        { p: 40, m: 'Analyzing lab results...' },
        { p: 55, m: 'Checking for drug interactions...' },
        { p: 70, m: 'Formulating medical recommendations...' },
        { p: 85, m: 'Verifying medical context...' },
        { p: 95, m: 'Preparing final report...' },
      ]
    };

    const steps = stepsMap[language] || stepsMap.en;
    setAnalysisMessage(language === 'ar' ? 'بدء التحليل الذكي...' : 'Starting intelligent analysis...');

    let currentStep = 0;
    const interval = setInterval(() => {
      if (currentStep < steps.length) {
        setAnalysisProgress(steps[currentStep].p);
        setAnalysisMessage(steps[currentStep].m);
        currentStep++;
      }
    }, 1200);

    try {
      const analysisPromise = analyzeMedicalReport(fileData, mimeType, medicalConditions, language);
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error("timeout")), 60000)
      );

      const analysis = await Promise.race([analysisPromise, timeoutPromise]) as AnalysisResult;
      
      clearInterval(interval);
      setAnalysisProgress(100);
      setAnalysisMessage(language === 'ar' ? 'اكتمل التحليل بنجاح!' : 'Analysis completed successfully!');
      
      if (!analysis || typeof analysis !== 'object') {
        throw new Error("Invalid analysis format");
      }

      setTimeout(() => {
        try {
          setResult(analysis);
          setIsAnalyzing(false);
          if (user) {
            addDoc(collection(db, `users/${user.uid}/history`), {
              ...analysis,
              createdAt: serverTimestamp(),
            }).catch(err => console.error("History save failed:", err));
          }
        } catch (err) {
          console.error("Error setting analysis result:", err);
          setErrorMessage(language === 'ar' ? 'فشل عرض نتائج التحليل.' : 'Failed to display analysis results.');
          setIsAnalyzing(false);
        }
      }, 800);
    } catch (error: any) {
      clearInterval(interval);
      setIsAnalyzing(false);
      console.error("Analysis failed:", error);
      let msg = language === 'ar' ? 'حدث خطأ أثناء التحليل. يرجى التأكد من جودة الصورة والمحاولة مرة أخرى.' : 'Analysis failed. Please ensure image quality and try again.';
      if (error.message?.includes('quota')) msg = language === 'ar' ? 'تم تجاوز حصة الاستخدام اليومية. يرجى المحاولة غداً.' : 'Daily quota exceeded. Please try again tomorrow.';
      if (error.message?.includes('network')) msg = language === 'ar' ? 'خطأ في الاتصال بالإنترنت. يرجى التحقق من اتصالك.' : 'Network error. Please check your connection.';
      if (error.message?.includes('timeout')) msg = language === 'ar' ? 'استغرق التحليل وقتاً طويلاً. يرجى المحاولة مرة أخرى بصورة أوضح.' : 'Analysis took too long. Please try again with a clearer image.';
      setErrorMessage(msg);
    }
  };

  const generateVisualSummary = async () => {
    if (!result) return;
    setIsGeneratingVisual(true);
    try {
      // Using a placeholder for visual summary generation as real image generation 
      // depends on specific API setup. For now, we'll use a high-quality medical illustration 
      // based on the summary.
      const seed = encodeURIComponent(result.summary.substring(0, 30));
      const imageUrl = `https://picsum.photos/seed/${seed}/800/400`;
      setVisualSummary(imageUrl);
    } catch (error) {
      console.error("Visual generation failed:", error);
      setErrorMessage(language === 'ar' ? "فشل إنشاء الملخص البصري." : "Failed to generate visual summary.");
    } finally {
      setIsGeneratingVisual(false);
    }
  };

  const exportToPDF = async () => {
    if (!reportRef.current || !result) return;
    setIsExporting(true);
    setErrorMessage(null);
    try {
      // Ensure all expanded sections are visible for the export if needed, 
      // or just capture current view. For a full report, we capture the ref.
      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: isDarkMode ? '#0f172a' : '#ffffff',
        windowWidth: reportRef.current.scrollWidth,
        windowHeight: reportRef.current.scrollHeight
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgProps = pdf.getImageProperties(imgData);
      const imgHeight = (imgProps.height * pdfWidth) / imgProps.width;
      
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
      heightLeft -= pdfHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, imgHeight);
        heightLeft -= pdfHeight;
      }

      pdf.save(`MedLens_Medical_Report_${new Date().getTime()}.pdf`);
    } catch (error) {
      console.error("PDF Export failed:", error);
      setErrorMessage("فشل تصدير التقرير. يرجى المحاولة مرة أخرى.");
    } finally {
      setIsExporting(false);
    }
  };

  const extractNumericValue = (val: string) => {
    const match = val.match(/(\d+(\.\d+)?)/);
    return match ? parseFloat(match[0]) : null;
  };

  const getComparisonData = (label: string) => {
    if (!result || !compareWith) return [];
    
    const currentFinding = result.findings.find(f => f.label === label);
    const previousFinding = compareWith.findings.find(f => f.label === label);
    
    if (!currentFinding || !previousFinding) return [];

    const currentVal = extractNumericValue(currentFinding.value);
    const previousVal = extractNumericValue(previousFinding.value);

    if (currentVal === null || previousVal === null) return [];

    return [
      { name: 'سابق', value: previousVal },
      { name: 'حالي', value: currentVal }
    ];
  };

  const getFullTrendData = () => {
    const dataMap: { [timestamp: number]: any } = {};
    const allReports = [...history];
    if (result) {
      allReports.push({ ...result, id: 'current', createdAt: { seconds: Date.now() / 1000 } } as any);
    }

    const filteredReports = allReports.filter(r => selectedTrendReports.includes(r.id));

    filteredReports.forEach(report => {
      const ts = report.createdAt?.seconds || 0;
      if (!dataMap[ts]) {
        dataMap[ts] = {
          date: report.id === 'current' ? 'الآن' : new Date(ts * 1000).toLocaleDateString('ar-EG'),
          timestamp: ts
        };
      }
      
      selectedTrendLabels.forEach(label => {
        const finding = report.findings.find(f => f.label === label);
        if (finding) {
          const val = extractNumericValue(finding.value);
          if (val !== null) {
            dataMap[ts][label] = val;
          }
        }
      });
    });

    return Object.values(dataMap).sort((a, b) => a.timestamp - b.timestamp);
  };

  const getAvailableTrendLabels = () => {
    const labels = new Set<string>();
    history.forEach(item => item.findings.forEach(f => {
      if (extractNumericValue(f.value) !== null) labels.add(f.label);
    }));
    if (result) result.findings.forEach(f => {
      if (extractNumericValue(f.value) !== null) labels.add(f.label);
    });
    return Array.from(labels);
  };

  const filteredHistory = history.filter(item => {
    const query = historySearchQuery.toLowerCase();
    const dateStr = item.createdAt?.toDate().toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US') || '';
    const summaryMatch = item.summary.toLowerCase().includes(query);
    const findingsMatch = item.findings.some(f => 
      f.label.toLowerCase().includes(query) || 
      f.value.toLowerCase().includes(query)
    );
    const dateMatch = dateStr.includes(query);
    
    const statusMatch = historyStatusFilter === 'all' || item.findings.some(f => f.status === historyStatusFilter);
    const interactionMatch = historyInteractionFilter === 'all' || (item.interactions && item.interactions.some(i => i.type === historyInteractionFilter));
    
    return (summaryMatch || findingsMatch || dateMatch) && statusMatch && interactionMatch;
  });

  const CHART_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

  const t = (key: string) => {
    const translations: Record<string, Record<string, string>> = {
      ar: {
        findings: 'النتائج التفصيلية',
        normal: 'طبيعي',
        warning: 'تنبيه',
        critical: 'حرج',
        details: 'اضغط للتفاصيل',
        explanation: 'التفسير المبسط:',
        significance: 'الأهمية الطبية:',
        implications: 'التأثيرات المحتملة:',
        history: 'مقارنة تاريخية',
        prev: 'القيمة السابقة',
        curr: 'القيمة الحالية',
        another: 'تحليل تقرير آخر',
        settings: 'الإعدادات',
        thresholds: 'تخصيص مستويات التنبيه',
        warn_level: 'مستوى التنبيه (تغيير %)',
        crit_level: 'مستوى الحرج (تغيير %)',
        save: 'حفظ الإعدادات',
        context_influence: 'تأثير السياق الطبي',
        edit: 'تعديل',
        interactions: 'التفاعلات الدوائية والغذائية',
        severity: 'الخطورة',
        low: 'منخفضة',
        medium: 'متوسطة',
        high: 'عالية',
        health_sync: 'مزامنة البيانات الصحية',
        sync_now: 'مزامنة الآن',
        display_options: 'خيارات العرض',
        show_explanation: 'إظهار التفسير',
        show_significance: 'إظهار الأهمية الطبية',
        show_implications: 'إظهار التأثيرات',
        patient_notes: 'ملاحظات المريض',
        add_notes: 'أضف ملاحظاتك هنا...',
        steps: 'الخطوات',
        heart_rate: 'نبض القلب',
        weight: 'الوزن',
        blood_type: 'فصيلة الدم',
        last_sync: 'آخر مزامنة',
        filter_status: 'تصفية حسب الحالة',
        filter_interaction: 'تصفية حسب التفاعل',
        all: 'الكل'
      },
      en: {
        findings: 'Clinical Findings & Biomarkers',
        normal: 'Normal Range',
        warning: 'Borderline/Warning',
        critical: 'Critical/Abnormal',
        details: 'Expand for Clinical Details',
        explanation: 'Clinical Interpretation:',
        significance: 'Pathophysiological Significance:',
        implications: 'Clinical Implications & Prognosis:',
        history: 'Longitudinal Comparison',
        prev: 'Baseline Value',
        curr: 'Current Value',
        another: 'Analyze New Report',
        settings: 'Configuration',
        thresholds: 'Analytical Alert Thresholds',
        warn_level: 'Warning Sensitivity (%)',
        crit_level: 'Critical Sensitivity (%)',
        save: 'Apply Configuration',
        context_influence: 'Clinical Context Integration',
        edit: 'Modify',
        interactions: 'Pharmacological & Dietary Interactions',
        severity: 'Risk Level',
        low: 'Low Risk',
        medium: 'Moderate Risk',
        high: 'High Risk',
        health_sync: 'Biometric Data Integration',
        sync_now: 'Synchronize Data',
        display_options: 'Interface Customization',
        show_explanation: 'Display Interpretation',
        show_significance: 'Display Significance',
        show_implications: 'Display Implications',
        patient_notes: 'Clinical Annotations',
        add_notes: 'Input clinical observations...',
        steps: 'Daily Activity',
        heart_rate: 'Resting Heart Rate',
        weight: 'Body Mass',
        blood_type: 'Serology/Blood Group',
        last_sync: 'Last Synchronization',
        filter_status: 'Filter by Status',
        filter_interaction: 'Filter by Interaction',
        all: 'All'
      }
    };
    return translations[language]?.[key] || translations.en[key] || key;
  };

  const getStatusLabel = (status: string) => {
    return t(status);
  };

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)] font-sans selection:bg-blue-100 transition-colors duration-300" dir={language === 'ar' ? 'rtl' : 'ltr'}>
      <AnimatePresence>
        {isAnalyzing && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-white/80 dark:bg-slate-900/80 backdrop-blur-md"
          >
            <div className="max-w-md w-full px-8 text-center space-y-8">
              <div className="relative w-32 h-32 mx-auto">
                <div className="absolute inset-0 border-4 border-blue-100 dark:border-blue-900/30 rounded-full" />
                <motion.div 
                  className="absolute inset-0 border-4 border-blue-600 rounded-full border-t-transparent"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Stethoscope className="w-12 h-12 text-blue-600 animate-pulse" />
                </div>
              </div>
              
              <div className="space-y-3">
                <h3 className="text-2xl font-black text-[var(--foreground)]">
                  {language === 'ar' ? 'جاري التحليل الذكي...' : 'Intelligent Analysis in Progress...'}
                </h3>
                <p className="text-[var(--muted)] font-medium">
                  {analysisMessage}
                </p>
              </div>

              <div className="space-y-2">
                <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-[var(--card-border)]">
                  <motion.div 
                    className="h-full bg-blue-600"
                    initial={{ width: 0 }}
                    animate={{ width: `${analysisProgress}%` }}
                    transition={{ duration: 0.5 }}
                  />
                </div>
                <div className="flex justify-between text-xs font-black text-blue-600">
                  <span>{analysisProgress}%</span>
                  <span>{language === 'ar' ? 'مكتمل' : 'Complete'}</span>
                </div>
              </div>

              <p className="text-xs text-[var(--muted)] leading-relaxed">
                {language === 'ar' 
                  ? 'يرجى عدم إغلاق الصفحة، نقوم بمعالجة البيانات الطبية بدقة فائقة لضمان أفضل النتائج.' 
                  : 'Please do not close the page. We are processing medical data with extreme precision to ensure the best results.'}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Header */}
      <header className="bg-[var(--card)]/80 backdrop-blur-md border-b border-[var(--card-border)] sticky top-0 z-30 transition-colors duration-300">
        <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div 
              className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-200 dark:shadow-none cursor-pointer transform hover:scale-105 transition-all"
              onClick={() => {
                setShowHistory(false);
                setShowProfile(false);
                setResult(null);
              }}
            >
              <FileText className="w-7 h-7 text-white" />
            </div>
            <div className="hidden sm:block">
              <h1 className="text-2xl font-black tracking-tight text-[var(--foreground)] leading-none">MedLens AI</h1>
              <p className="text-[10px] font-bold text-blue-600 uppercase tracking-[0.2em] mt-1">{language === 'ar' ? 'عدسة الطب الذكية' : 'Smart Medical Lens'}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 md:gap-4">
            {/* Language Toggle */}
            <button 
              onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
              className="flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-black bg-[var(--background)] border border-[var(--card-border)] text-[var(--muted)] hover:text-blue-600 hover:border-blue-400 transition-all uppercase"
            >
              <Globe className="w-4 h-4" />
              <span>{language === 'ar' ? 'English' : 'العربية'}</span>
            </button>

            <div className="h-8 w-px bg-[var(--card-border)] mx-1" />

            {/* Tools Group */}
            <div className="flex items-center gap-1 bg-[var(--background)] p-1 rounded-2xl border border-[var(--card-border)]">
              <button 
                onClick={() => setIsDarkMode(!isDarkMode)}
                className="p-2 rounded-xl text-[var(--muted)] hover:text-blue-600 hover:bg-[var(--card)] transition-all"
                title={isDarkMode ? "الوضع المضيء" : "الوضع الليلي"}
              >
                {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
              
              {user && (
                <>
                  <button 
                    onClick={() => {
                      setShowTrendDashboard(!showTrendDashboard);
                      setShowHistory(false);
                      setShowProfile(false);
                    }}
                    className={`p-2 rounded-xl transition-all ${showTrendDashboard ? 'bg-blue-600 text-white shadow-md' : 'text-[var(--muted)] hover:text-blue-600 hover:bg-[var(--card)]'}`}
                    title="تحليل التوجهات"
                  >
                    <TrendingUp className="w-5 h-5" />
                  </button>
                  <button 
                    onClick={() => {
                      setShowHistory(!showHistory);
                      setShowProfile(false);
                      setShowTrendDashboard(false);
                    }}
                    className={`p-2 rounded-xl transition-all ${showHistory ? 'bg-blue-600 text-white shadow-md' : 'text-[var(--muted)] hover:text-blue-600 hover:bg-[var(--card)]'}`}
                    title="السجل"
                  >
                    <History className="w-5 h-5" />
                  </button>
                </>
              )}
              
              <button 
                onClick={() => setShowSettings(!showSettings)}
                className="p-2 rounded-xl text-[var(--muted)] hover:text-blue-600 hover:bg-[var(--card)] transition-all"
                title="الإعدادات"
              >
                <Settings className="w-5 h-5" />
              </button>
            </div>

            <div className="h-8 w-px bg-[var(--card-border)] mx-1" />

            {user ? (
              <div className="flex items-center gap-3">
                <div className="relative group">
                  <button 
                    onClick={() => setShowProfile(!showProfile)}
                    className={`flex items-center gap-3 p-1 pr-4 rounded-2xl transition-all border ${showProfile ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-900/20' : 'border-transparent hover:bg-[var(--background)]'}`}
                  >
                    <div className="text-right hidden lg:block">
                      <p className="text-xs font-black text-[var(--foreground)] leading-none">{user.displayName || 'مستخدم'}</p>
                      <p className="text-[9px] text-[var(--muted)] font-bold mt-1">{user.email}</p>
                    </div>
                    {user.photoURL ? (
                      <img src={user.photoURL} alt="User" className="w-10 h-10 rounded-xl border-2 border-white dark:border-slate-800 shadow-sm" />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-black">
                        {user.displayName?.charAt(0) || 'U'}
                      </div>
                    )}
                  </button>
                  
                  {/* Quick Profile Actions Dropdown */}
                  <div className="absolute top-full left-0 md:left-auto md:right-0 mt-2 w-48 bg-[var(--card)] border border-[var(--card-border)] rounded-2xl shadow-2xl opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-all z-50 overflow-hidden py-2">
                    <button 
                      onClick={() => setShowProfile(true)}
                      className="w-full px-4 py-2 text-right text-xs font-bold hover:bg-blue-50 dark:hover:bg-blue-900/10 transition-colors flex items-center justify-between"
                    >
                      <span>الملف الشخصي</span>
                      <UserIcon className="w-4 h-4 text-blue-600" />
                    </button>
                    <div className="h-px bg-[var(--card-border)] my-1 mx-2" />
                    <button 
                      onClick={handleLogout}
                      className="w-full px-4 py-2 text-right text-xs font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 transition-colors flex items-center justify-between"
                    >
                      <span>تسجيل الخروج</span>
                      <LogOut className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button 
                onClick={() => setShowAuthModal(true)}
                className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 text-white rounded-2xl text-sm font-black hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 dark:shadow-none"
              >
                <LogIn className="w-4 h-4" />
                {language === 'ar' ? 'دخول' : 'Login'}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Global Loading Indicator */}
      <AnimatePresence>
        {(isAnalyzing || isGeneratingVisual || isExporting) && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-[60] bg-blue-600 text-white px-6 py-2 rounded-full shadow-lg flex items-center gap-3 text-sm font-bold"
          >
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            {isAnalyzing ? 'جاري التحليل...' : isGeneratingVisual ? 'جاري إنشاء الملخص البصري...' : 'جاري تصدير التقرير...'}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettings && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSettings(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-[var(--card)] w-full max-w-md rounded-[2.5rem] border border-[var(--card-border)] shadow-2xl relative z-10 overflow-hidden"
            >
              <div className="p-8">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-2xl font-black flex items-center gap-3">
                    <Settings className="w-6 h-6 text-blue-600" />
                    {t('settings')}
                  </h3>
                  <button onClick={() => setShowSettings(false)} className="p-2 hover:bg-[var(--background)] rounded-xl transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-6">
                  <div>
                    <h4 className="text-sm font-bold mb-4 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-orange-500" />
                      {t('thresholds')}
                    </h4>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <div className="flex justify-between text-xs font-bold">
                          <span>{t('warn_level')}</span>
                          <span className="text-orange-600">{thresholds.warning}%</span>
                        </div>
                        <input 
                          type="range" 
                          min="5" 
                          max="40" 
                          value={thresholds.warning}
                          onChange={(e) => setThresholds({...thresholds, warning: parseInt(e.target.value)})}
                          className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-orange-500"
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between text-xs font-bold">
                          <span>{t('crit_level')}</span>
                          <span className="text-red-600">{thresholds.critical}%</span>
                        </div>
                        <input 
                          type="range" 
                          min="30" 
                          max="100" 
                          value={thresholds.critical}
                          onChange={(e) => setThresholds({...thresholds, critical: parseInt(e.target.value)})}
                          className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-red-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-[var(--card-border)]">
                    <h4 className="text-sm font-bold mb-4 flex items-center gap-2">
                      <Eye className="w-4 h-4 text-blue-500" />
                      {t('display_options')}
                    </h4>
                    <div className="space-y-3">
                      <label className="flex items-center justify-between cursor-pointer group">
                        <span className="text-xs font-medium text-[var(--muted)] group-hover:text-[var(--foreground)]">{t('show_explanation')}</span>
                        <input 
                          type="checkbox" 
                          checked={visibleFields.explanation}
                          onChange={(e) => setVisibleFields({...visibleFields, explanation: e.target.checked})}
                          className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                      </label>
                      <label className="flex items-center justify-between cursor-pointer group">
                        <span className="text-xs font-medium text-[var(--muted)] group-hover:text-[var(--foreground)]">{t('show_significance')}</span>
                        <input 
                          type="checkbox" 
                          checked={visibleFields.significance}
                          onChange={(e) => setVisibleFields({...visibleFields, significance: e.target.checked})}
                          className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                      </label>
                      <label className="flex items-center justify-between cursor-pointer group">
                        <span className="text-xs font-medium text-[var(--muted)] group-hover:text-[var(--foreground)]">{t('show_implications')}</span>
                        <input 
                          type="checkbox" 
                          checked={visibleFields.implications}
                          onChange={(e) => setVisibleFields({...visibleFields, implications: e.target.checked})}
                          className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-[var(--card-border)]">
                    <h4 className="text-sm font-bold mb-4 flex items-center gap-2">
                      <Activity className="w-4 h-4 text-green-500" />
                      {t('health_sync')}
                    </h4>
                    <div className="p-4 bg-[var(--background)] rounded-2xl border border-[var(--card-border)] space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <p className="text-[10px] text-[var(--muted)] uppercase font-bold">{t('steps')}</p>
                          <p className="text-sm font-black">{healthData.steps || '---'}</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-[10px] text-[var(--muted)] uppercase font-bold">{t('heart_rate')}</p>
                          <p className="text-sm font-black">{healthData.heartRate || '---'} bpm</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => {
                          // Mock sync
                          setHealthData({
                            steps: '8,432',
                            heartRate: '72',
                            weight: '75kg',
                            bloodType: 'O+',
                            lastSync: new Date().toLocaleString()
                          });
                        }}
                        className="w-full py-2 bg-green-500/10 text-green-600 text-xs font-bold rounded-xl hover:bg-green-500/20 transition-all flex items-center justify-center gap-2"
                      >
                        <Plus className="w-3 h-3" />
                        {t('sync_now')}
                      </button>
                      {healthData.lastSync && (
                        <p className="text-[8px] text-center text-[var(--muted)]">{t('last_sync')}: {healthData.lastSync}</p>
                      )}
                    </div>
                  </div>
                </div>

                <button 
                  onClick={() => setShowSettings(false)}
                  className="w-full mt-8 py-4 bg-blue-600 text-white font-bold rounded-2xl shadow-lg shadow-blue-200 dark:shadow-none hover:bg-blue-700 transition-all"
                >
                  {t('save')}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {showAuthModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAuthModal(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-md bg-[var(--card)] rounded-[2.5rem] border border-[var(--card-border)] p-8 shadow-2xl overflow-hidden"
            >
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-2xl font-black text-[var(--foreground)]">
                  {authMode === 'login' 
                    ? (language === 'ar' ? 'تسجيل الدخول' : 'Sign In') 
                    : authMode === 'signup' 
                    ? (language === 'ar' ? 'إنشاء حساب' : 'Create Account') 
                    : (language === 'ar' ? 'استعادة كلمة المرور' : 'Reset Password')}
                </h3>
                <button onClick={() => setShowAuthModal(false)} className="p-2 hover:bg-[var(--background)] rounded-full transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="space-y-4">
                {authMode === 'signup' && (
                  <div className="space-y-1">
                    <label className={`text-xs font-bold text-[var(--muted)] ${language === 'ar' ? 'mr-1' : 'ml-1'}`}>
                      {language === 'ar' ? 'الاسم' : 'Name'}
                    </label>
                    <div className="relative">
                      <UserIcon className={`absolute ${language === 'ar' ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--muted)]`} />
                      <input 
                        type="text" 
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className={`w-full p-4 ${language === 'ar' ? 'pr-12' : 'pl-12'} bg-[var(--background)] border border-[var(--card-border)] rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 transition-all`}
                        placeholder={language === 'ar' ? "الاسم الكامل" : "Full Name"}
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1">
                  <label className={`text-xs font-bold text-[var(--muted)] ${language === 'ar' ? 'mr-1' : 'ml-1'}`}>
                    {language === 'ar' ? 'البريد الإلكتروني' : 'Email Address'}
                  </label>
                  <div className="relative">
                    <Mail className={`absolute ${language === 'ar' ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--muted)]`} />
                    <input 
                      type="email" 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className={`w-full p-4 ${language === 'ar' ? 'pr-12' : 'pl-12'} bg-[var(--background)] border border-[var(--card-border)] rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 transition-all`}
                      placeholder="example@mail.com"
                    />
                  </div>
                </div>

                {authMode !== 'reset' && (
                  <div className="space-y-1">
                    <label className={`text-xs font-bold text-[var(--muted)] ${language === 'ar' ? 'mr-1' : 'ml-1'}`}>
                      {language === 'ar' ? 'كلمة المرور' : 'Password'}
                    </label>
                    <div className="relative">
                      <Lock className={`absolute ${language === 'ar' ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--muted)]`} />
                      <input 
                        type={showPassword ? "text" : "password"} 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={`w-full p-4 ${language === 'ar' ? 'pr-12 pl-12' : 'pl-12 pr-12'} bg-[var(--background)] border border-[var(--card-border)] rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 transition-all`}
                        placeholder="••••••••"
                      />
                      <button 
                        onClick={() => setShowPassword(!showPassword)}
                        className={`absolute ${language === 'ar' ? 'left-4' : 'right-4'} top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-blue-600`}
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>
                )}

                {authError && <p className="text-xs text-red-500 font-bold text-center">{authError}</p>}

                <button 
                  onClick={authMode === 'login' ? handleLogin : authMode === 'signup' ? handleSignup : handleResetPassword}
                  disabled={authLoading}
                  className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl shadow-lg shadow-blue-100 dark:shadow-none transition-all flex items-center justify-center gap-2"
                >
                  {authLoading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    language === 'ar' ? 'متابعة' : 'Continue'
                  )}
                </button>

                <div className="relative py-4">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-[var(--card-border)]"></div></div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-[var(--card)] px-2 text-[var(--muted)]">
                      {language === 'ar' ? 'أو' : 'OR'}
                    </span>
                  </div>
                </div>

                <button 
                  onClick={handleGoogleLogin}
                  className="w-full py-4 bg-[var(--background)] border border-[var(--card-border)] text-[var(--foreground)] font-bold rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-all flex items-center justify-center gap-3"
                >
                  <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/action/google.svg" className="w-5 h-5" alt="Google" />
                  {language === 'ar' ? 'المتابعة باستخدام جوجل' : 'Continue with Google'}
                </button>

                <div className="text-center space-y-2 pt-4">
                  {authMode === 'login' ? (
                    <>
                      <button onClick={() => setAuthMode('reset')} className="text-xs text-blue-600 font-bold hover:underline">
                        {language === 'ar' ? 'نسيت كلمة المرور؟' : 'Forgot Password?'}
                      </button>
                      <p className="text-xs text-[var(--muted)]">
                        {language === 'ar' ? 'ليس لديك حساب؟ ' : "Don't have an account? "}
                        <button onClick={() => setAuthMode('signup')} className="text-blue-600 font-bold hover:underline">
                          {language === 'ar' ? 'إنشاء حساب جديد' : 'Create new account'}
                        </button>
                      </p>
                    </>
                  ) : (
                    <p className="text-xs text-[var(--muted)]">
                      {language === 'ar' ? 'لديك حساب بالفعل؟ ' : 'Already have an account? '}
                      <button onClick={() => setAuthMode('login')} className="text-blue-600 font-bold hover:underline">
                        {language === 'ar' ? 'تسجيل الدخول' : 'Sign In'}
                      </button>
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <main className="max-w-5xl mx-auto px-6 py-12">
        <AnimatePresence mode="wait">
          {showProfile && user ? (
            <motion.div 
              key="profile"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-2xl mx-auto space-y-8"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-3xl font-black text-[var(--foreground)]">
                  {language === 'ar' ? 'الملف الشخصي' : 'User Profile'}
                </h2>
                <button 
                  onClick={() => setShowProfile(false)}
                  className="text-[var(--muted)] hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="bg-[var(--card)] p-8 rounded-[2rem] border border-[var(--card-border)] shadow-sm space-y-8">
                <div className="flex flex-col items-center gap-4">
                  <img src={user.photoURL || ''} alt="Profile" className="w-24 h-24 rounded-full border-4 border-blue-50 dark:border-blue-900/30 shadow-lg" />
                  <div className="text-center">
                    <p className="text-sm text-[var(--muted)]">
                      {language === 'ar' ? 'تم الانضمام في ' : 'Joined on '}
                      {user.metadata.creationTime ? new Date(user.metadata.creationTime).toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US') : '---'}
                    </p>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-[var(--foreground)]">
                      {language === 'ar' ? 'الاسم الكامل' : 'Full Name'}
                    </label>
                    <input 
                      type="text" 
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full p-4 bg-[var(--background)] border border-[var(--card-border)] rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                      placeholder={language === 'ar' ? "أدخل اسمك" : "Enter your name"}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-bold text-[var(--foreground)]">
                      {language === 'ar' ? 'البريد الإلكتروني' : 'Email Address'}
                    </label>
                    <input 
                      type="email" 
                      value={user.email || ''}
                      disabled
                      className="w-full p-4 bg-[var(--background)] border border-[var(--card-border)] rounded-xl opacity-60 cursor-not-allowed"
                    />
                    <p className="text-[10px] text-[var(--muted)]">
                      {language === 'ar' 
                        ? 'لا يمكن تغيير البريد الإلكتروني حالياً.' 
                        : 'Email address cannot be changed at this time.'}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-bold text-[var(--foreground)] flex items-center gap-2">
                      <Stethoscope className="w-4 h-4 text-blue-600" />
                      {language === 'ar' ? 'السجل الطبي الدائم' : 'Permanent Medical History'}
                    </label>
                    <div className="space-y-4">
                      <textarea 
                        value={editMedicalConditions}
                        onChange={(e) => setEditMedicalConditions(e.target.value)}
                        className="w-full p-4 bg-[var(--background)] border border-[var(--card-border)] rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all h-32 resize-none text-sm"
                        placeholder={language === 'ar' ? "أدخل الأمراض المزمنة، الحساسية، أو العمليات السابقة..." : "Enter chronic diseases, allergies, or previous surgeries..."}
                      />
                      <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl border border-blue-100 dark:border-blue-900/30">
                        <h5 className="text-[10px] font-black text-blue-600 uppercase mb-2 flex items-center gap-2">
                          <Info className="w-3 h-3" />
                          {language === 'ar' ? 'نصيحة ذكية' : 'Smart Tip'}
                        </h5>
                        <p className="text-[10px] text-blue-700 dark:text-blue-300 leading-relaxed">
                          {language === 'ar' 
                            ? 'كلما كان سجلك الطبي أكثر تفصيلاً، زادت قدرة الذكاء الاصطناعي على اكتشاف التداخلات الدوائية الخطيرة وتقديم نصائح دقيقة تناسب حالتك.' 
                            : 'The more detailed your medical history, the better AI can detect dangerous drug interactions and provide accurate advice tailored to your condition.'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <button 
                    onClick={handleUpdateProfile}
                    disabled={isUpdatingProfile || (editName === user.displayName && editMedicalConditions === medicalConditions)}
                    className="w-full py-4 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 dark:disabled:bg-slate-800 text-white font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-100 dark:shadow-none"
                  >
                    {isUpdatingProfile ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <Save className="w-5 h-5" />
                    )}
                    {language === 'ar' ? 'حفظ التغييرات' : 'Save Changes'}
                  </button>
                </div>
              </div>

              <div className="bg-red-50 dark:bg-red-900/10 p-6 rounded-2xl border border-red-100 dark:border-red-900/30">
                <h4 className="text-red-700 dark:text-red-400 font-bold mb-2 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  {language === 'ar' ? 'منطقة الخطر' : 'Danger Zone'}
                </h4>
                <p className="text-xs text-red-600 dark:text-red-300 mb-4">
                  {language === 'ar' ? 'تسجيل الخروج سيؤدي إلى إنهاء جلستك الحالية.' : 'Logging out will end your current session.'}
                </p>
                <button 
                  onClick={handleLogout}
                  className="px-6 py-2 bg-red-600 text-white text-sm font-bold rounded-lg hover:bg-red-700 transition-colors"
                >
                  {language === 'ar' ? 'تسجيل الخروج' : 'Logout'}
                </button>
              </div>
            </motion.div>
          ) : showHistory ? (
            <motion.div 
              key="history"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <h2 className="text-3xl font-black text-[var(--foreground)]">سجل التحاليل</h2>
                  <p className="text-sm text-[var(--muted)] mt-1">تصفح وابحث في نتائجك السابقة</p>
                </div>
                <div className="flex flex-col md:flex-row items-center gap-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative w-full md:w-48">
                      <Search className={`absolute ${language === 'ar' ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--muted)]`} />
                      <input 
                        type="text"
                        placeholder={language === 'ar' ? "بحث..." : "Search..."}
                        value={historySearchQuery}
                        onChange={(e) => setHistorySearchQuery(e.target.value)}
                        className={`w-full ${language === 'ar' ? 'pr-10 pl-4' : 'pl-10 pr-4'} py-2 bg-[var(--card)] border border-[var(--card-border)] rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all`}
                      />
                    </div>
                    
                    <select 
                      value={historyStatusFilter}
                      onChange={(e) => setHistoryStatusFilter(e.target.value as any)}
                      className="px-3 py-2 bg-[var(--card)] border border-[var(--card-border)] rounded-xl text-xs font-bold text-[var(--foreground)] outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                    >
                      <option value="all">{language === 'ar' ? 'كل الحالات' : 'All Statuses'}</option>
                      <option value="normal">{t('normal')}</option>
                      <option value="warning">{t('warning')}</option>
                      <option value="critical">{t('critical')}</option>
                    </select>

                    <select 
                      value={historyInteractionFilter}
                      onChange={(e) => setHistoryInteractionFilter(e.target.value as any)}
                      className="px-3 py-2 bg-[var(--card)] border border-[var(--card-border)] rounded-xl text-xs font-bold text-[var(--foreground)] outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                    >
                      <option value="all">{language === 'ar' ? 'كل التفاعلات' : 'All Interactions'}</option>
                      <option value="drug-drug">{language === 'ar' ? 'دواء - دواء' : 'Drug-Drug'}</option>
                      <option value="drug-food">{language === 'ar' ? 'دواء - غذاء' : 'Drug-Food'}</option>
                      <option value="condition-drug">{language === 'ar' ? 'حالة - دواء' : 'Condition-Drug'}</option>
                    </select>
                  </div>

                  <button 
                    onClick={() => {
                      setShowHistory(false);
                      setShowProfile(false);
                      setShowTrendDashboard(false);
                      setResult(null);
                    }}
                    className="text-blue-600 font-bold flex items-center gap-2 hover:underline whitespace-nowrap"
                  >
                    {language === 'ar' ? (
                      <>
                        العودة للمحلل
                        <ArrowRight className="w-5 h-5" />
                      </>
                    ) : (
                      <>
                        <ArrowLeft className="w-5 h-5" />
                        Back to Analyzer
                      </>
                    )}
                  </button>
                </div>
              </div>

              {history.length === 0 ? (
                <div className="bg-[var(--card)] p-20 rounded-[3rem] border border-[var(--card-border)] text-center space-y-4">
                  <div className="w-20 h-20 bg-[var(--background)] rounded-full flex items-center justify-center mx-auto">
                    <Clock className="w-10 h-10 text-[var(--muted)]" />
                  </div>
                  <p className="text-[var(--muted)] font-medium">لا يوجد سجل تحاليل بعد. ابدأ بتحليل أول تقرير لك!</p>
                </div>
              ) : filteredHistory.length === 0 ? (
                <div className="bg-[var(--card)] p-20 rounded-[3rem] border border-[var(--card-border)] text-center space-y-4">
                  <div className="w-20 h-20 bg-[var(--background)] rounded-full flex items-center justify-center mx-auto">
                    <Search className="w-10 h-10 text-[var(--muted)]" />
                  </div>
                  <p className="text-[var(--muted)] font-medium">لا توجد نتائج تطابق بحثك.</p>
                  <button onClick={() => setHistorySearchQuery('')} className="text-blue-600 font-bold hover:underline">عرض الكل</button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {filteredHistory.map((item) => (
                    <div 
                      key={item.id} 
                      onClick={() => {
                        setResult(item);
                        setShowHistory(false);
                      }}
                      className="bg-[var(--card)] p-6 rounded-3xl border border-[var(--card-border)] hover:border-blue-400 cursor-pointer transition-all group"
                    >
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-[var(--background)] rounded-xl flex items-center justify-center group-hover:bg-blue-600 transition-colors">
                            <FileText className="w-5 h-5 text-blue-600 group-hover:text-white" />
                          </div>
                          <div>
                            <p className="text-xs text-[var(--muted)]">{item.createdAt?.toDate().toLocaleDateString('ar-EG')}</p>
                            <h4 className="font-bold text-[var(--foreground)] truncate max-w-[200px]">{item.summary}</h4>
                          </div>
                        </div>
                        <ChevronLeft className="w-5 h-5 text-[var(--muted)] group-hover:text-blue-600 transition-colors" />
                      </div>
                      <div className="flex gap-2">
                        {item.findings.slice(0, 2).map((f, i) => (
                          <span key={i} className="px-2 py-1 bg-[var(--background)] rounded-md text-[10px] text-[var(--muted)] border border-[var(--card-border)]">
                            {f.label}
                          </span>
                        ))}
                        {item.findings.length > 2 && <span className="text-[10px] text-[var(--muted)]">+{item.findings.length - 2}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          ) : showTrendDashboard ? (
            <motion.div 
              key="trends"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <h2 className="text-3xl font-black text-[var(--foreground)]">تحليل التوجهات المتقدم</h2>
                  <div className="flex items-center gap-2 px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-600 rounded-full text-xs font-bold">
                    <Sparkles className="w-3 h-3" />
                    مقارنة متعددة النقاط
                  </div>
                </div>
                <button 
                  onClick={() => setShowTrendDashboard(false)}
                  className="text-blue-600 font-bold flex items-center gap-2 hover:underline"
                >
                  العودة
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Selection Sidebar */}
                <div className="lg:col-span-4 space-y-6">
                  {/* Findings Selection */}
                  <div className="bg-[var(--card)] p-6 rounded-[2rem] border border-[var(--card-border)] shadow-sm">
                    <h3 className="font-bold mb-4 flex items-center gap-2 text-sm">
                      <Activity className="w-4 h-4 text-blue-600" />
                      1. اختر الفحوصات للمقارنة
                    </h3>
                    <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                      {getAvailableTrendLabels().map(label => (
                        <button
                          key={label}
                          onClick={() => {
                            if (selectedTrendLabels.includes(label)) {
                              setSelectedTrendLabels(selectedTrendLabels.filter(l => l !== label));
                            } else {
                              setSelectedTrendLabels([...selectedTrendLabels, label]);
                            }
                          }}
                          className={`w-full p-3 rounded-xl border ${language === 'ar' ? 'text-right' : 'text-left'} transition-all flex items-center justify-between group ${
                            selectedTrendLabels.includes(label) 
                              ? 'bg-blue-600 border-blue-600 text-white shadow-md' 
                              : 'bg-[var(--background)] border-[var(--card-border)] hover:border-blue-400'
                          }`}
                        >
                          <span className="font-bold text-xs">{label}</span>
                          {selectedTrendLabels.includes(label) ? (
                            <Check className="w-4 h-4 text-white" />
                          ) : (
                            <Plus className="w-4 h-4 text-[var(--muted)]" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Reports Selection */}
                  <div className="bg-[var(--card)] p-6 rounded-[2rem] border border-[var(--card-border)] shadow-sm">
                    <h3 className="font-bold mb-4 flex items-center gap-2 text-sm">
                      <Clock className="w-4 h-4 text-blue-600" />
                      2. اختر التقارير المشمولة
                    </h3>
                    <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                      {[...(result ? [{ ...result, id: 'current', createdAt: { seconds: Date.now() / 1000 } }] : []), ...history].map(report => (
                        <button
                          key={report.id}
                          onClick={() => {
                            if (selectedTrendReports.includes(report.id)) {
                              setSelectedTrendReports(selectedTrendReports.filter(id => id !== report.id));
                            } else {
                              setSelectedTrendReports([...selectedTrendReports, report.id]);
                            }
                          }}
                          className={`w-full p-3 rounded-xl border ${language === 'ar' ? 'text-right' : 'text-left'} transition-all flex items-center justify-between group ${
                            selectedTrendReports.includes(report.id) 
                              ? 'bg-blue-600 border-blue-600 text-white shadow-md' 
                              : 'bg-[var(--background)] border-[var(--card-border)] hover:border-blue-400'
                          }`}
                        >
                          <div className={language === 'ar' ? 'text-right' : 'text-left'}>
                            <p className="font-bold text-xs">{report.id === 'current' ? (language === 'ar' ? 'التحليل الحالي' : 'Current Analysis') : report.summary.substring(0, 20) + '...'}</p>
                            <p className={`text-[10px] ${selectedTrendReports.includes(report.id) ? 'text-blue-100' : 'text-[var(--muted)]'}`}>
                              {report.id === 'current' ? (language === 'ar' ? 'الآن' : 'Now') : new Date(report.createdAt?.seconds * 1000).toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US')}
                            </p>
                          </div>
                          {selectedTrendReports.includes(report.id) ? (
                            <Check className="w-4 h-4 text-white" />
                          ) : (
                            <Plus className="w-4 h-4 text-[var(--muted)]" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Visualization Area */}
                <div className="lg:col-span-8">
                  {selectedTrendLabels.length > 0 && selectedTrendReports.length > 1 ? (
                    <div className="bg-[var(--card)] p-8 rounded-[2.5rem] border border-[var(--card-border)] shadow-sm h-full min-h-[600px] flex flex-col">
                      <div className="flex items-center justify-between mb-8">
                        <div>
                          <h3 className="text-2xl font-black text-blue-600">التمثيل البياني للتوجهات</h3>
                          <p className="text-sm text-[var(--muted)] mt-1">مقارنة {selectedTrendLabels.length} فحوصات عبر {selectedTrendReports.length} تقارير</p>
                        </div>
                      </div>

                      <div className="flex-grow min-h-[400px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={getFullTrendData()}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} opacity={0.1} />
                            <XAxis 
                              dataKey="date" 
                              stroke="#94a3b8" 
                              fontSize={12} 
                              tickMargin={10}
                            />
                            <YAxis 
                              stroke="#94a3b8" 
                              fontSize={12}
                              tickFormatter={(val) => val.toFixed(1)}
                            />
                            <Tooltip 
                              contentStyle={{ 
                                backgroundColor: '#1e293b', 
                                border: 'none', 
                                borderRadius: '16px', 
                                boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                                padding: '12px'
                              }}
                              itemStyle={{ fontWeight: 'bold' }}
                              labelStyle={{ color: '#94a3b8', marginBottom: '4px', fontSize: '10px' }}
                            />
                            <RechartsLegend 
                              verticalAlign="top" 
                              height={36}
                              iconType="circle"
                              formatter={(value) => <span className="text-xs font-bold text-[var(--foreground)]">{value}</span>}
                            />
                            {selectedTrendLabels.map((label, index) => (
                              <Line 
                                key={label}
                                type="monotone" 
                                dataKey={label} 
                                stroke={CHART_COLORS[index % CHART_COLORS.length]} 
                                strokeWidth={4} 
                                dot={{ r: 6, fill: CHART_COLORS[index % CHART_COLORS.length], strokeWidth: 2, stroke: '#fff' }}
                                activeDot={{ r: 8, strokeWidth: 0 }}
                                animationDuration={1500}
                              />
                            ))}
                          </LineChart>
                        </ResponsiveContainer>
                      </div>

                      {/* Advanced Insights */}
                      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
                        {selectedTrendLabels.map((label, index) => {
                          const data = getFullTrendData().filter(d => d[label] !== undefined);
                          if (data.length < 2) return null;
                          
                          const first = data[0][label];
                          const last = data[data.length - 1][label];
                          const diff = last - first;
                          const percent = ((diff / first) * 100).toFixed(1);
                          const isSignificant = Math.abs(parseFloat(percent)) > 20;

                          return (
                            <div key={label} className="p-4 bg-[var(--background)] rounded-2xl border border-[var(--card-border)]">
                              <div className="flex items-center gap-2 mb-2">
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }} />
                                <h4 className="font-bold text-xs">{label}</h4>
                              </div>
                              <div className="flex items-center justify-between">
                                <div className={`flex items-center gap-1 text-sm font-black ${diff > 0 ? 'text-blue-600' : diff < 0 ? 'text-orange-600' : 'text-slate-500'}`}>
                                  {diff > 0 ? <TrendingUp className="w-4 h-4" /> : diff < 0 ? <TrendingDown className="w-4 h-4" /> : null}
                                  {Math.abs(parseFloat(percent))}%
                                </div>
                                {isSignificant && (
                                  <span className="text-[8px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-black animate-pulse">تغيير ملحوظ</span>
                                )}
                              </div>
                              <p className="text-[10px] text-[var(--muted)] mt-2 leading-relaxed">
                                {isSignificant 
                                  ? `تغيير كبير في مستويات ${label}. يُنصح بمراجعة الطبيب لمناقشة هذا التطور.` 
                                  : `مستويات ${label} مستقرة نسبياً ضمن النطاقات المتوقعة.`}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-[var(--card)] p-20 rounded-[2.5rem] border border-[var(--card-border)] text-center h-full flex flex-col items-center justify-center space-y-6">
                      <div className="w-24 h-24 bg-blue-50 dark:bg-blue-900/20 rounded-full flex items-center justify-center relative">
                        <TrendingUp className="w-12 h-12 text-blue-600" />
                        <div className="absolute -top-2 -right-2 w-8 h-8 bg-orange-500 text-white rounded-full flex items-center justify-center text-xs font-bold animate-bounce">!</div>
                      </div>
                      <div className="max-w-sm space-y-2">
                        <h3 className="text-2xl font-black">تخصيص المقارنة المتقدمة</h3>
                        <p className="text-[var(--muted)]">
                          {selectedTrendLabels.length === 0 
                            ? 'يرجى اختيار فحص واحد على الأقل من القائمة اليمنى.' 
                            : 'يرجى اختيار تقريرين على الأقل لمشاهدة التوجهات عبر الزمن.'}
                        </p>
                      </div>
                      <div className="flex gap-4">
                        <div className="flex flex-col items-center gap-1">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${selectedTrendLabels.length > 0 ? 'bg-green-500 text-white' : 'bg-slate-200 text-slate-500'}`}>1</div>
                          <span className="text-[10px] font-bold">الفحوصات</span>
                        </div>
                        <div className="w-8 h-px bg-slate-200 mt-4" />
                        <div className="flex flex-col items-center gap-1">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${selectedTrendReports.length > 1 ? 'bg-green-500 text-white' : 'bg-slate-200 text-slate-500'}`}>2</div>
                          <span className="text-[10px] font-bold">التقارير</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ) : !result ? (
            <motion.div 
              key="upload"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="max-w-3xl mx-auto"
            >
              <div className="text-center mb-16">
                <h2 className="text-5xl font-black text-[var(--foreground)] mb-6 leading-[1.1] tracking-tight">
                  {language === 'ar' ? (
                    <>افهم تقاريرك الطبية <br /> <span className="text-blue-600">بوضوح تام</span></>
                  ) : (
                    <>Understand Your Medical <br /> <span className="text-blue-600">Reports Clearly</span></>
                  )}
                </h2>
                <p className="text-[var(--muted)] text-xl max-w-xl mx-auto leading-relaxed">
                  {language === 'ar' 
                    ? 'قم برفع صورة للتحليل أو التقرير الطبي، وسيقوم الذكاء الاصطناعي بتبسيطه لك في ثوانٍ' 
                    : 'Upload a photo of your medical report, and AI will simplify it for you in seconds'}
                </p>
              </div>

                {/* Medical Conditions Input */}
                <div className="mb-10 bg-[var(--card)] p-8 rounded-[2.5rem] border border-[var(--card-border)] shadow-xl shadow-slate-200/50 dark:shadow-none relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full -mr-16 -mt-16 transition-transform group-hover:scale-110" />
                  <label className="block text-base font-black text-[var(--foreground)] mb-4 flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                      <Stethoscope className="w-5 h-5 text-blue-600" />
                    </div>
                    {language === 'ar' ? 'هل تعاني من أمراض مزمنة أو حالات معينة؟ (اختياري)' : 'Do you have any chronic conditions? (Optional)'}
                  </label>
                  
                  <button
                    onClick={() => setShowCommonChips(!showCommonChips)}
                    className="mb-6 flex items-center gap-2 px-5 py-3 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-2xl text-sm font-black transition-all hover:bg-blue-100 dark:hover:bg-blue-900/40 border border-blue-100 dark:border-blue-900/30"
                  >
                    <LayoutGrid className="w-4 h-4" />
                    {language === 'ar' ? 'عرض الأمراض والأدوية الشائعة' : 'Show Common Conditions & Meds'}
                    {showCommonChips ? <ChevronUp className="w-4 h-4 ml-auto" /> : <ChevronDown className="w-4 h-4 ml-auto" />}
                  </button>

                  <AnimatePresence>
                    {showCommonChips && (
                      <motion.div 
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="space-y-4 mb-6 p-6 bg-slate-50 dark:bg-slate-900/30 rounded-3xl border border-slate-100 dark:border-slate-800/50">
                          <div>
                            <p className="text-[10px] font-black text-[var(--muted)] uppercase mb-2 tracking-wider">
                              {language === 'ar' ? 'أمراض وحالات شائعة' : 'Common Conditions'}
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {[
                                { id: 'diabetes', ar: 'السكري', en: 'Diabetes', icon: '🩸' },
                                { id: 'hypertension', ar: 'ضغط الدم', en: 'Hypertension', icon: '💓' },
                                { id: 'heart', ar: 'أمراض القلب', en: 'Heart Disease', icon: '🫀' },
                                { id: 'asthma', ar: 'الربو', en: 'Asthma', icon: '🫁' },
                                { id: 'allergy', ar: 'حساسية', en: 'Allergy', icon: '🤧' },
                                { id: 'thyroid', ar: 'الغدة الدرقية', en: 'Thyroid', icon: '🦋' },
                                { id: 'kidney', ar: 'أمراض الكلى', en: 'Kidney Disease', icon: '🧬' },
                                { id: 'liver', ar: 'أمراض الكبد', en: 'Liver Disease', icon: '🧪' },
                                { id: 'anemia', ar: 'فقر الدم', en: 'Anemia', icon: '🩸' },
                                { id: 'obesity', ar: 'السمنة', en: 'Obesity', icon: '⚖️' },
                                { id: 'arthritis', ar: 'التهاب المفاصل', en: 'Arthritis', icon: '🦴' },
                                { id: 'migraine', ar: 'الصداع النصفي', en: 'Migraine', icon: '🧠' },
                                { id: 'epilepsy', ar: 'الصرع', en: 'Epilepsy', icon: '⚡' },
                                { id: 'cancer', ar: 'السرطان', en: 'Cancer', icon: '🎗️' },
                              ].map((condition) => {
                                const label = language === 'ar' ? condition.ar : condition.en;
                                const isSelected = medicalConditions.includes(label);
                                return (
                                  <button
                                    key={condition.id}
                                    onClick={() => {
                                      if (isSelected) {
                                        setMedicalConditions(prev => prev.replace(new RegExp(`${label},?\\s*`, 'g'), '').trim().replace(/,$/, ''));
                                      } else {
                                        setMedicalConditions(prev => prev ? `${prev}, ${label}` : label);
                                      }
                                    }}
                                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border flex items-center gap-2 ${
                                      isSelected 
                                        ? 'bg-blue-600 border-blue-600 text-white shadow-md scale-105' 
                                        : 'bg-[var(--background)] border-[var(--card-border)] text-[var(--muted)] hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50/50'
                                    }`}
                                  >
                                    <span>{condition.icon}</span>
                                    {label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div>
                            <p className="text-[10px] font-black text-[var(--muted)] uppercase mb-2 tracking-wider">
                              {language === 'ar' ? 'أدوية شائعة' : 'Common Medications'}
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {[
                                { id: 'aspirin', ar: 'أسبرين', en: 'Aspirin', icon: '💊' },
                                { id: 'metformin', ar: 'ميتفورمين', en: 'Metformin', icon: '💊' },
                                { id: 'atorvastatin', ar: 'أتورفاستاتين', en: 'Atorvastatin', icon: '💊' },
                                { id: 'levothyroxine', ar: 'ليفوثيروكسين', en: 'Levothyroxine', icon: '💊' },
                                { id: 'insulin', ar: 'أنسولين', en: 'Insulin', icon: '💉' },
                                { id: 'lisinopril', ar: 'ليزينوبريل', en: 'Lisinopril', icon: '💊' },
                                { id: 'amlodipine', ar: 'أملوديبين', en: 'Amlodipine', icon: '💊' },
                                { id: 'omeprazole', ar: 'أوميبرازول', en: 'Omeprazole', icon: '💊' },
                                { id: 'paracetamol', ar: 'باراسيتامول', en: 'Paracetamol', icon: '💊' },
                                { id: 'ibuprofen', ar: 'إيبوبروفين', en: 'Ibuprofen', icon: '💊' },
                                { id: 'ventolin', ar: 'فنتولين', en: 'Ventolin', icon: '🌬️' },
                                { id: 'warfarin', ar: 'وارفارين', en: 'Warfarin', icon: '🩸' },
                              ].map((med) => {
                                const label = language === 'ar' ? med.ar : med.en;
                                const isSelected = medicalConditions.includes(label);
                                return (
                                  <button
                                    key={med.id}
                                    onClick={() => {
                                      if (isSelected) {
                                        setMedicalConditions(prev => prev.replace(new RegExp(`${label},?\\s*`, 'g'), '').trim().replace(/,$/, ''));
                                      } else {
                                        setMedicalConditions(prev => prev ? `${prev}, ${label}` : label);
                                      }
                                    }}
                                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border flex items-center gap-2 ${
                                      isSelected 
                                        ? 'bg-orange-600 border-orange-600 text-white shadow-md scale-105' 
                                        : 'bg-[var(--background)] border-[var(--card-border)] text-[var(--muted)] hover:border-orange-400 hover:text-orange-600 hover:bg-orange-50/50'
                                    }`}
                                  >
                                    <span>{med.icon}</span>
                                    {label}
                                  </button>
                                );
                              })}
                              {medicalConditions && (
                                <button 
                                  onClick={() => setMedicalConditions('')}
                                  className="px-4 py-2 rounded-xl text-xs font-bold text-red-500 hover:bg-red-50 transition-all flex items-center gap-2"
                                >
                                  <X className="w-3 h-3" />
                                  {language === 'ar' ? 'مسح الكل' : 'Clear All'}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <textarea
                    value={medicalConditions}
                    onChange={(e) => setMedicalConditions(e.target.value)}
                    placeholder={language === 'ar' ? "أو اكتب هنا بالتفصيل: مثال: حساسية من البنسلين، عمليات سابقة..." : "Or type details here: e.g., Penicillin allergy, previous surgeries..."}
                    className="w-full p-5 bg-[var(--background)] border border-[var(--card-border)] rounded-2xl text-base focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none h-32 placeholder:text-slate-400"
                  />
                  <div className="flex items-center gap-2 mt-4 text-[11px] font-bold text-[var(--muted)]">
                    <Info className="w-3.5 h-3.5 text-blue-500" />
                    <span>{language === 'ar' ? 'إضافة حالتك الصحية تساعد الذكاء الاصطناعي في تقديم تحليل أكثر دقة وتوصيات مخصصة لك' : 'Adding your health context helps AI provide more accurate analysis and personalized recommendations'}</span>
                  </div>
                </div>

              <div 
                onClick={() => fileInputRef.current?.click()}
                className={`relative border-2 border-dashed rounded-[2rem] p-12 transition-all cursor-pointer group flex flex-col items-center justify-center gap-6 ${
                  fileData ? 'border-blue-500 bg-blue-50/30 dark:bg-blue-900/10' : 'border-[var(--card-border)] bg-[var(--card)] hover:border-blue-400 hover:bg-[var(--background)]'
                }`}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleImageUpload} 
                  accept="image/*,.pdf" 
                  className="hidden" 
                />
                
                {fileData ? (
                  <div className="relative w-full aspect-[16/9] rounded-3xl overflow-hidden shadow-2xl border border-[var(--card-border)] bg-white dark:bg-slate-800 flex items-center justify-center group">
                    {mimeType === 'application/pdf' ? (
                      <div className="flex flex-col items-center gap-4">
                        <div className="w-24 h-24 bg-red-50 dark:bg-red-900/20 rounded-2xl flex items-center justify-center">
                          <FileText className="w-12 h-12 text-red-600" />
                        </div>
                        <p className="font-black text-slate-600 dark:text-slate-300">
                          {language === 'ar' ? 'مستند PDF جاهز للتحليل' : 'PDF Document Ready'}
                        </p>
                      </div>
                    ) : (
                      <img src={fileData} alt="Report" className="w-full h-full object-cover" />
                    )}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center backdrop-blur-sm">
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                          <RefreshCw className="w-6 h-6 text-white animate-spin-slow" />
                        </div>
                        <p className="text-white font-black px-6 py-2 rounded-full border border-white/30">
                          {language === 'ar' ? 'تغيير الملف' : 'Change File'}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-8 py-4">
                    <div className="w-28 h-28 bg-gradient-to-br from-blue-500 to-blue-700 rounded-[2.5rem] flex items-center justify-center shadow-2xl shadow-blue-200 dark:shadow-none group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
                      <Upload className="w-12 h-12 text-white" />
                    </div>
                    <div className="text-center space-y-3">
                      <p className="text-3xl font-black text-[var(--foreground)] tracking-tight">
                        {language === 'ar' ? 'اختر ملف التقرير' : 'Select Report File'}
                      </p>
                      <p className="text-base text-[var(--muted)] font-bold max-w-xs mx-auto">
                        {language === 'ar' ? 'قم برفع صورة أو ملف PDF للتحليل الفوري' : 'Upload an image or PDF for instant analysis'}
                      </p>
                    </div>
                    <div className="flex gap-3">
                      {['JPG', 'PNG', 'PDF'].map(ext => (
                        <span key={ext} className="px-4 py-1.5 bg-[var(--background)] border border-[var(--card-border)] rounded-xl text-[10px] font-black text-[var(--muted)] uppercase tracking-widest">{ext}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-8 flex flex-col items-center gap-6">
                {errorMessage && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="w-full p-4 bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30 rounded-2xl flex items-center gap-3 text-red-600 dark:text-red-400 text-sm font-bold"
                  >
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    {errorMessage}
                  </motion.div>
                )}

                <button 
                  onClick={handleAnalyze}
                  disabled={!fileData || isAnalyzing}
                  className="w-full py-5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 dark:disabled:bg-slate-800 text-white text-xl font-bold rounded-2xl shadow-xl shadow-blue-200 dark:shadow-none transition-all flex flex-col items-center justify-center gap-3 active:scale-[0.98] overflow-hidden relative"
                >
                  {isAnalyzing ? (
                    <div className="w-full px-8 space-y-3">
                      <div className="flex items-center justify-center gap-3">
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span className="text-sm md:text-base">{analysisMessage}</span>
                      </div>
                      <div className="w-full h-1.5 bg-white/20 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${analysisProgress}%` }}
                          transition={{ duration: 0.5 }}
                          className="h-full bg-white"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-3">
                      {language === 'ar' ? 'تحليل التقرير الآن' : language === 'en' ? 'Analyze Report Now' : language === 'fr' ? 'Analyser le rapport' : language === 'es' ? 'Analizar informe' : 'Bericht analysieren'}
                      <ArrowRight className={`w-6 h-6 ${language === 'ar' ? 'rotate-180' : ''}`} />
                    </div>
                  )}
                </button>

                {!user && (
                  <p className="text-xs text-[var(--muted)] text-center">
                    <button onClick={() => setShowAuthModal(true)} className="text-blue-600 font-bold hover:underline">سجل دخولك</button> لحفظ نتائج تحاليلك في السجل الخاص بك.
                  </p>
                )}

                <div className="flex items-center gap-6 text-[var(--muted)] text-sm font-medium">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4" />
                    خصوصية تامة
                  </div>
                  <div className="w-1 h-1 bg-[var(--card-border)] rounded-full" />
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4" />
                    تحليل دقيق
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="results"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8"
              ref={reportRef}
            >
              {/* Sidebar: Summary & Stats */}
              <div className="lg:col-span-4 space-y-6">
                <div className="bg-[var(--card)] p-8 rounded-[2rem] border border-[var(--card-border)] shadow-sm">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/20 rounded-xl flex items-center justify-center">
                        <Info className="w-6 h-6 text-blue-600" />
                      </div>
                      <h3 className="font-bold text-lg text-[var(--foreground)]">
                        {language === 'ar' ? 'ملخص الحالة' : language === 'en' ? 'Case Summary' : language === 'fr' ? 'Résumé du cas' : language === 'es' ? 'Resumen del caso' : 'Fallzusammenfassung'}
                      </h3>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => setShowCompareModal(true)}
                        className="p-2 text-[var(--muted)] hover:text-blue-600 transition-colors"
                        title="مقارنة مع فحص سابق"
                      >
                        <GitCompare className="w-5 h-5" />
                      </button>
                      <button 
                        onClick={handleShare}
                        className="p-2 text-[var(--muted)] hover:text-blue-600 transition-colors"
                        title="مشاركة التحليل"
                      >
                        <Share2 className="w-5 h-5" />
                      </button>
                      <button 
                        onClick={exportToPDF}
                        disabled={isExporting}
                        className="p-2 text-[var(--muted)] hover:text-blue-600 transition-colors"
                        title="تصدير PDF"
                      >
                        {isExporting ? <div className="w-5 h-5 border-2 border-blue-600/30 border-t-blue-600 rounded-full animate-spin" /> : <Download className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>
                  <p className={`text-[var(--muted)] leading-relaxed ${language === 'ar' ? 'text-right' : 'text-left'} mb-6`}>
                    {result.summary}
                  </p>

                  <div className="mb-6 p-6 bg-blue-50 dark:bg-blue-900/10 rounded-[2rem] border-2 border-blue-200 dark:border-blue-800 relative group shadow-lg shadow-blue-100/50 dark:shadow-none">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-sm font-black text-blue-800 dark:text-blue-300 flex items-center gap-2">
                        <Stethoscope className="w-5 h-5" />
                        {t('context_influence')}
                      </h4>
                      <button 
                        onClick={() => {
                          if (isEditingContext) {
                            setMedicalConditions(tempContext);
                          } else {
                            setTempContext(medicalConditions);
                          }
                          setIsEditingContext(!isEditingContext);
                        }}
                        className="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-blue-200 dark:border-blue-700 text-blue-600 text-[10px] font-bold hover:bg-blue-50 transition-all"
                      >
                        {isEditingContext ? (
                          <>
                            <Check className="w-3 h-3" />
                            {language === 'ar' ? 'حفظ' : 'Save'}
                          </>
                        ) : (
                          <>
                            <Settings className="w-3 h-3" />
                            {language === 'ar' ? 'تعديل السياق' : 'Edit Context'}
                          </>
                        )}
                      </button>
                    </div>
                    
                    {isEditingContext ? (
                      <div className="space-y-3">
                        <textarea 
                          value={tempContext}
                          onChange={(e) => setTempContext(e.target.value)}
                          className="w-full p-4 bg-white dark:bg-slate-800 border-2 border-blue-300 dark:border-blue-700 rounded-2xl text-sm outline-none focus:ring-4 focus:ring-blue-500/20 min-h-[120px] transition-all"
                          placeholder={t('add_notes')}
                        />
                        <p className="text-[10px] text-blue-500 font-bold italic">
                          {language === 'ar' 
                            ? '* تعديل السياق هنا سيؤثر على التحليلات المستقبلية.' 
                            : '* Modifying context here will influence future analyses.'}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className="p-3 bg-white/80 dark:bg-slate-800/80 rounded-xl border border-blue-100 dark:border-blue-900/30">
                          <p className="text-xs text-blue-700 dark:text-blue-300 leading-relaxed font-medium">
                            {result.patientContextInfluence}
                          </p>
                        </div>
                        {medicalConditions && (
                          <div className="pt-3 border-t border-blue-200/50 dark:border-blue-800/50">
                            <div className="flex items-center gap-2 mb-2">
                              <div className="w-1 h-3 bg-blue-500 rounded-full" />
                              <p className="text-[10px] font-black text-blue-500 uppercase tracking-wider">{t('patient_notes')}</p>
                            </div>
                            <p className="text-xs text-slate-700 dark:text-slate-300 italic bg-blue-100/30 dark:bg-blue-900/20 p-3 rounded-xl border border-blue-100/50 dark:border-blue-900/30">
                              "{medicalConditions}"
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {result.interactions && result.interactions.length > 0 && (
                    <div className="mb-6 p-6 bg-orange-50 dark:bg-orange-900/10 rounded-[2rem] border border-orange-100 dark:border-orange-900/30">
                      <h4 className="text-xs font-bold text-orange-700 dark:text-orange-400 mb-4 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4" />
                        {t('interactions')}
                      </h4>
                      <div className="space-y-3">
                        {result.interactions.map((interaction, idx) => (
                          <div key={idx} className="p-3 bg-white/50 dark:bg-slate-800/50 rounded-xl border border-orange-100 dark:border-orange-900/30">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-[10px] font-black uppercase text-orange-600">{interaction.item}</span>
                              <span className={`px-2 py-0.5 rounded-full text-[8px] font-bold uppercase ${
                                interaction.severity === 'high' ? 'bg-red-100 text-red-700' :
                                interaction.severity === 'medium' ? 'bg-orange-100 text-orange-700' :
                                'bg-blue-100 text-blue-700'
                              }`}>
                                {t(interaction.severity)}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-600 dark:text-slate-400 leading-relaxed">{interaction.explanation}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <button 
                    onClick={generateVisualSummary}
                    disabled={isGeneratingVisual}
                    className="w-full py-3 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-bold rounded-xl border border-blue-100 dark:border-blue-900/30 transition-all flex items-center justify-center gap-2 hover:bg-blue-100 dark:hover:bg-blue-900/40"
                  >
                    {isGeneratingVisual ? (
                      <div className="w-4 h-4 border-2 border-blue-600/30 border-t-blue-600 rounded-full animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    إنشاء ملخص بصري
                  </button>
                </div>

                {visualSummary && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-[var(--card)] p-4 rounded-[2rem] border border-[var(--card-border)] shadow-sm overflow-hidden"
                  >
                    <div className="flex items-center gap-2 mb-3 px-2">
                      <ImageIcon className="w-4 h-4 text-blue-600" />
                      <span className="text-xs font-bold">تمثيل بصري للنتائج</span>
                    </div>
                    <img src={visualSummary} alt="Visual Summary" className="w-full h-48 object-cover rounded-xl" />
                  </motion.div>
                )}

                {compareWith && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-blue-600 text-white p-6 rounded-[2rem] shadow-xl relative overflow-hidden"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-bold flex items-center gap-2">
                        <GitCompare className="w-5 h-5" />
                        وضع المقارنة نشط
                      </h3>
                      <button onClick={() => setCompareWith(null)} className="p-1 hover:bg-white/20 rounded-lg">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-blue-100 mb-4">
                      يتم مقارنة النتائج الحالية مع فحص بتاريخ {new Date(compareWith.createdAt?.seconds * 1000).toLocaleDateString('ar-EG')}
                    </p>
                  </motion.div>
                )}

                <div className="bg-[var(--card)] p-8 rounded-[2rem] border border-[var(--card-border)] shadow-sm">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="font-bold flex items-center gap-2 text-[var(--foreground)]">
                      <MessageSquare className="w-5 h-5 text-blue-600" />
                      {language === 'ar' ? 'أسئلة مقترحة للطبيب' : language === 'en' ? 'Suggested Questions for Doctor' : language === 'fr' ? 'Questions suggérées pour le médecin' : language === 'es' ? 'Preguntas sugeridas para el médico' : 'Vorgeschlagene Fragen für den Arzt'}
                    </h3>
                  </div>
                  <div className="space-y-4">
                    {result.doctorQuestions.map((q, i) => (
                      <div key={i} className="p-4 bg-[var(--background)] rounded-xl text-sm text-[var(--foreground)] border border-[var(--card-border)] leading-relaxed">
                        {q}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-900 text-white p-8 rounded-[2rem] shadow-xl relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/20 blur-3xl rounded-full -mr-16 -mt-16 group-hover:bg-blue-600/40 transition-all" />
                  <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-blue-400" />
                    {language === 'ar' ? 'مصادر تعليمية' : language === 'en' ? 'Educational Resources' : language === 'fr' ? 'Ressources éducatives' : language === 'es' ? 'Recursos educativos' : 'Bildungsressourcen'}
                  </h3>
                  <div className="space-y-4 relative z-10">
                    <a href="https://www.mayoclinic.org/tests-procedures" target="_blank" className="block p-3 bg-white/5 hover:bg-white/10 rounded-xl transition-all border border-white/10">
                      <p className="text-xs font-bold mb-1 flex items-center justify-between">
                        {language === 'ar' ? 'دليل الفحوصات المخبرية' : 'Lab Tests Guide'}
                        <ExternalLink className="w-3 h-3" />
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {language === 'ar' ? 'فهم أعمق لكل أنواع التحاليل الطبية.' : 'Deeper understanding of all types of medical tests.'}
                      </p>
                    </a>
                    <a href="https://medlineplus.gov/lab-tests/" target="_blank" className="block p-3 bg-white/5 hover:bg-white/10 rounded-xl transition-all border border-white/10">
                      <p className="text-xs font-bold mb-1 flex items-center justify-between">
                        {language === 'ar' ? 'موسوعة الاختبارات الطبية' : 'Medical Tests Encyclopedia'}
                        <ExternalLink className="w-3 h-3" />
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {language === 'ar' ? 'شروحات مبسطة من مصادر عالمية موثوقة.' : 'Simplified explanations from trusted global sources.'}
                      </p>
                    </a>
                  </div>
                </div>

                      <button 
                        onClick={() => setResult(null)}
                        className="w-full py-4 bg-[var(--card)] hover:bg-[var(--background)] text-[var(--muted)] font-bold rounded-2xl border border-[var(--card-border)] transition-all flex items-center justify-center gap-2"
                      >
                        <ChevronLeft className={`w-5 h-5 ${language === 'ar' ? 'rotate-180' : ''}`} />
                        {t('another')}
                      </button>
                    </div>

                    {/* Main Content: Findings & Interactions */}
                    <div className="lg:col-span-8 space-y-8">
                      {/* Findings Grid */}
                      <div className="bg-[var(--card)] p-8 rounded-[2rem] border border-[var(--card-border)] shadow-sm">
                        <div className="flex items-center justify-between mb-8">
                          <h3 className="font-bold text-xl flex items-center gap-3 text-[var(--foreground)]">
                            <Stethoscope className="w-6 h-6 text-blue-600" />
                            {t('findings')}
                            <div className="relative inline-block">
                              <button 
                                onMouseEnter={() => setShowStatusTooltip(true)}
                                onMouseLeave={() => setShowStatusTooltip(false)}
                                className="p-1 text-slate-400 hover:text-blue-600 transition-colors"
                              >
                                <Info className="w-4 h-4" />
                              </button>
                              <AnimatePresence>
                                {showStatusTooltip && (
                                  <motion.div
                                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                    className={`absolute z-50 bottom-full ${language === 'ar' ? 'right-0' : 'left-0'} mb-3 w-72 p-5 bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-700 pointer-events-none`}
                                  >
                                    <h4 className="font-black text-sm mb-4 text-[var(--foreground)]">
                                      {language === 'ar' ? 'دليل مستويات النتائج' : 'Status Level Guide'}
                                    </h4>
                                    <div className="space-y-4">
                                      <div className="flex items-start gap-3">
                                        <div className="w-8 h-8 rounded-lg bg-green-50 dark:bg-green-900/20 flex items-center justify-center shrink-0">
                                          <CheckCircle2 className="w-5 h-5 text-green-600" />
                                        </div>
                                        <div>
                                          <p className="text-xs font-bold text-green-700 dark:text-green-400">
                                            {language === 'ar' ? 'طبيعي (Normal)' : 'Normal'}
                                          </p>
                                          <p className="text-[10px] text-slate-500 leading-relaxed">
                                            {language === 'ar' ? 'القيم تقع ضمن النطاق المرجعي المتوقع.' : 'Values are within the expected reference range.'}
                                          </p>
                                        </div>
                                      </div>
                                      <div className="flex items-start gap-3">
                                        <div className="w-8 h-8 rounded-lg bg-orange-50 dark:bg-orange-900/20 flex items-center justify-center shrink-0">
                                          <AlertTriangle className="w-5 h-5 text-orange-600" />
                                        </div>
                                        <div>
                                          <p className="text-xs font-bold text-orange-700 dark:text-orange-400">
                                            {language === 'ar' ? 'تنبيه (Warning)' : 'Warning'}
                                          </p>
                                          <p className="text-[10px] text-slate-500 leading-relaxed">
                                            {language === 'ar' ? 'القيم خارج النطاق قليلاً، يفضل المتابعة.' : 'Values are slightly outside the range, monitoring advised.'}
                                          </p>
                                        </div>
                                      </div>
                                      <div className="flex items-start gap-3">
                                        <div className="w-8 h-8 rounded-lg bg-red-50 dark:bg-red-900/20 flex items-center justify-center shrink-0">
                                          <AlertCircle className="w-5 h-5 text-red-600" />
                                        </div>
                                        <div>
                                          <p className="text-xs font-bold text-red-700 dark:text-red-400">
                                            {language === 'ar' ? 'حرج (Critical)' : 'Critical'}
                                          </p>
                                          <p className="text-[10px] text-slate-500 leading-relaxed">
                                            {language === 'ar' ? 'القيم خارج النطاق بشكل ملحوظ، تتطلب استشارة طبية فورية.' : 'Values are significantly outside the range, immediate medical attention may be needed.'}
                                          </p>
                                        </div>
                                      </div>
                                    </div>
                                    <div className={`absolute -bottom-2 ${language === 'ar' ? 'right-6' : 'left-6'} w-4 h-4 bg-white dark:bg-slate-800 border-r border-b border-slate-100 dark:border-slate-700 rotate-45`} />
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          </h3>
                    <div className="flex bg-[var(--background)] p-1 rounded-xl border border-[var(--card-border)]">
                      <button 
                        onClick={() => setFindingsView('grid')}
                        className={`p-2 rounded-lg transition-all ${findingsView === 'grid' ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600' : 'text-[var(--muted)]'}`}
                      >
                        <LayoutGrid className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => setFindingsView('list')}
                        className={`p-2 rounded-lg transition-all ${findingsView === 'list' ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600' : 'text-[var(--muted)]'}`}
                      >
                        <List className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className={`grid gap-6 ${findingsView === 'grid' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
                    {result.findings.map((finding, i) => (
                      <div 
                        key={i} 
                        onClick={() => setExpandedFinding(expandedFinding === i ? null : i)}
                        className={`p-6 rounded-2xl border transition-all group cursor-pointer ${
                          expandedFinding === i 
                            ? 'border-blue-500 bg-blue-50/10 dark:bg-blue-900/5 ring-1 ring-blue-500/20' 
                            : 'border-[var(--card-border)] bg-[var(--background)] hover:bg-[var(--card)] hover:border-blue-300'
                        } ${findingsView === 'list' ? 'flex flex-col' : ''}`}
                      >
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
                          <div className="flex items-center gap-3">
                            <div className={`w-2 h-10 rounded-full ${
                              finding.status === 'normal' ? 'bg-green-500' :
                              finding.status === 'warning' ? 'bg-orange-500' :
                              'bg-red-500 animate-pulse shadow-[0_0_10px_rgba(239,68,68,0.5)]'
                            }`} />
                            <div>
                              <span className="font-bold text-lg text-[var(--foreground)] group-hover:text-blue-600 transition-colors">{finding.label}</span>
                              <p className="text-2xl font-black text-[var(--foreground)]">{finding.value}</p>
                            </div>
                          </div>
                            <div className="flex flex-wrap items-center gap-3">
                              {expandedFinding !== i && findingsView !== 'list' && (
                                <span className="text-[10px] text-blue-500 font-bold opacity-0 group-hover:opacity-100 transition-opacity">{t('details')}</span>
                              )}
                              <span className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider ${
                                finding.status === 'normal' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                                finding.status === 'warning' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' :
                                'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                              }`}>
                                {getStatusLabel(finding.status)}
                              </span>
                              <div className={`p-1.5 rounded-full transition-transform ${expandedFinding === i ? 'rotate-90 bg-blue-100 text-blue-600' : 'text-[var(--muted)]'}`}>
                                <ChevronRight className={`w-4 h-4 ${language === 'ar' ? '' : 'rotate-180'}`} />
                              </div>
                            </div>
                        </div>
                        
                        <AnimatePresence>
                          {(expandedFinding === i || findingsView === 'list') && (
                            <motion.div 
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ type: 'spring', damping: 20, stiffness: 100 }}
                              className="overflow-hidden"
                            >
                              <div className="space-y-4 pt-4 border-t border-[var(--card-border)]">
                                {visibleFields.explanation && (
                                  <div className="p-4 bg-white/50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700">
                                    <p className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-2">
                                      <Info className="w-4 h-4 text-blue-500" />
                                      {language === 'ar' ? 'التفسير المبسط:' : 'Simplified Interpretation:'}
                                    </p>
                                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{finding.explanation}</p>
                                  </div>
                                )}
                                
                                <div className={`grid gap-4 ${findingsView === 'grid' ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
                                  {visibleFields.significance && (
                                    <div className="p-4 bg-blue-50/30 dark:bg-blue-900/10 rounded-xl border border-blue-100/50 dark:border-blue-900/30">
                                      <p className="text-sm font-bold text-blue-700 dark:text-blue-400 mb-1 flex items-center gap-2">
                                        <Activity className="w-4 h-4" />
                                        {language === 'ar' ? 'الأهمية الطبية:' : 'Medical Significance:'}
                                      </p>
                                      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed italic">{finding.significance}</p>
                                    </div>
                                  )}

                                  {visibleFields.implications && (
                                    <div className="p-4 bg-purple-50/30 dark:bg-purple-900/10 rounded-xl border border-purple-100/50 dark:border-purple-900/30">
                                      <p className="text-sm font-bold text-purple-700 dark:text-purple-400 mb-1 flex items-center gap-2">
                                        <ShieldCheck className="w-4 h-4" />
                                        {language === 'ar' ? 'التأثيرات المحتملة:' : 'Potential Implications:'}
                                      </p>
                                      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed italic">{finding.implications}</p>
                                    </div>
                                  )}
                                </div>

                                {compareWith && compareWith.findings.find(f => f.label === finding.label) && (
                                  <div className="p-6 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800">
                                    <div className="flex items-center justify-between mb-4">
                                      <h4 className="font-bold text-sm flex items-center gap-2">
                                        <History className="w-4 h-4 text-blue-500" />
                                        مقارنة تاريخية
                                      </h4>
                                      {(() => {
                                        const prev = extractNumericValue(compareWith.findings.find(f => f.label === finding.label)!.value);
                                        const curr = extractNumericValue(finding.value);
                                        if (prev !== null && curr !== null) {
                                          const diff = curr - prev;
                                          const percentChange = (diff / prev) * 100;
                                          const isSignificant = Math.abs(percentChange) > thresholds.warning;
                                          const isCritical = Math.abs(percentChange) > thresholds.critical;

                                          return (
                                            <div className="flex flex-col items-end">
                                              <div className={`flex items-center gap-1 text-xs font-bold ${diff > 0 ? 'text-blue-600' : diff < 0 ? 'text-orange-600' : 'text-slate-500'}`}>
                                                {diff > 0 ? <TrendingUp className="w-3 h-3" /> : diff < 0 ? <TrendingDown className="w-3 h-3" /> : null}
                                                {Math.abs(diff).toFixed(1)} ({Math.abs(percentChange).toFixed(1)}%)
                                              </div>
                                              {isSignificant && (
                                                <span className={`text-[8px] font-black uppercase mt-1 animate-pulse ${isCritical ? 'text-red-500' : 'text-orange-500'}`}>
                                                  {isCritical ? 'CRITICAL CHANGE!' : 'SIGNIFICANT CHANGE!'}
                                                </span>
                                              )}
                                            </div>
                                          );
                                        }
                                        return null;
                                      })()}
                                    </div>
                                    
                                    <div className="grid grid-cols-2 gap-4 mb-4">
                            <div className={language === 'ar' ? 'text-right' : 'text-left'}>
                              <p className="text-[10px] text-slate-400 uppercase font-bold mb-1">{t('prev')}</p>
                              <p className="font-black text-slate-600 dark:text-slate-300">{compareWith.findings.find(f => f.label === finding.label)!.value}</p>
                            </div>
                            <div className={language === 'ar' ? 'text-right' : 'text-left'}>
                              <p className="text-[10px] text-blue-400 uppercase font-bold mb-1">{t('curr')}</p>
                              <p className="font-black text-blue-600 dark:text-blue-300">{finding.value}</p>
                            </div>
                                    </div>

                                    {extractNumericValue(finding.value) !== null && extractNumericValue(compareWith.findings.find(f => f.label === finding.label)!.value) !== null && (
                                      <div className="h-32 w-full">
                                        <ResponsiveContainer width="100%" height="100%">
                                          <LineChart data={getComparisonData(finding.label)}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                                            <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} />
                                            <YAxis hide />
                                            <Tooltip 
                                              contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', fontSize: '10px' }}
                                              itemStyle={{ color: '#60a5fa' }}
                                            />
                                            <Line type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4, fill: '#3b82f6' }} />
                                          </LineChart>
                                        </ResponsiveContainer>
                                      </div>
                                    )}
                                  </div>
                                )}

                                {finding.resourceLink && (
                                  <a 
                                    href={finding.resourceLink} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="flex items-center justify-center gap-2 w-full py-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs font-bold text-blue-600 hover:bg-blue-50 transition-colors border border-slate-100 dark:border-slate-700"
                                  >
                                    <Search className="w-4 h-4" />
                                    البحث عن مقالات طبية ذات صلة
                                  </a>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Interactions & Recommendations */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="bg-[var(--card)] p-8 rounded-[2rem] border border-[var(--card-border)] shadow-sm">
                    <h3 className="font-bold mb-6 flex items-center gap-2 text-orange-600">
                      <AlertTriangle className="w-5 h-5" />
                      {t('interactions')}
                    </h3>
                    <div className="space-y-4">
                      {result.interactions.map((item, i) => (
                        <div key={i} className="p-4 bg-white/50 dark:bg-slate-800/50 rounded-2xl border border-orange-100 dark:border-orange-900/30">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-black uppercase text-orange-600">{item.item}</span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              item.severity === 'high' ? 'bg-red-100 text-red-700' :
                              item.severity === 'medium' ? 'bg-orange-100 text-orange-700' :
                              'bg-blue-100 text-blue-700'
                            }`}>
                              {t(item.severity)}
                            </span>
                          </div>
                          <p className="text-sm text-[var(--muted)] leading-relaxed">{item.explanation}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-[var(--card)] p-8 rounded-[2rem] border border-[var(--card-border)] shadow-sm">
                    <h3 className="font-bold mb-6 flex items-center gap-2 text-green-600">
                      <CheckCircle2 className="w-5 h-5" />
                      {language === 'ar' ? 'توصيات مخصصة' : 'Personalized Recommendations'}
                    </h3>
                    <ul className="space-y-4">
                      {result.recommendations.map((item, i) => (
                        <li key={i} className="flex gap-3 text-sm text-[var(--muted)] leading-relaxed">
                          <div className="w-1.5 h-1.5 bg-green-400 rounded-full mt-2 shrink-0" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Comparison Modal */}
        <AnimatePresence>
          {showCompareModal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowCompareModal(false)}
                className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="relative w-full max-w-lg bg-[var(--card)] rounded-[2.5rem] border border-[var(--card-border)] shadow-2xl overflow-hidden"
              >
                <div className="p-8">
                  <div className="flex items-center justify-between mb-8">
                    <h3 className="text-2xl font-black flex items-center gap-3">
                      <GitCompare className="w-6 h-6 text-blue-600" />
                      مقارنة النتائج
                    </h3>
                    <button onClick={() => setShowCompareModal(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors">
                      <X className="w-6 h-6" />
                    </button>
                  </div>

                  <p className="text-[var(--muted)] mb-6 text-sm">اختر فحصاً سابقاً من سجلك لمقارنته مع النتائج الحالية:</p>

                  <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                    {history.length > 0 ? (
                      history.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => {
                            setCompareWith(item);
                            setShowCompareModal(false);
                          }}
                          className="w-full p-4 rounded-2xl border border-[var(--card-border)] bg-[var(--background)] hover:border-blue-500 hover:bg-blue-50/10 transition-all flex items-center justify-between group"
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/20 rounded-xl flex items-center justify-center group-hover:bg-blue-100 transition-colors">
                              <History className="w-5 h-5 text-blue-600" />
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-sm">{item.summary.substring(0, 40)}...</p>
                              <p className="text-[10px] text-[var(--muted)] uppercase font-bold mt-1">
                                {new Date(item.createdAt?.seconds * 1000).toLocaleDateString('ar-EG')}
                              </p>
                            </div>
                          </div>
                          <ChevronRight className="w-5 h-5 text-[var(--muted)] group-hover:text-blue-600 transition-colors" />
                        </button>
                      ))
                    ) : (
                      <div className="text-center py-12">
                        <div className="w-16 h-16 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
                          <History className="w-8 h-8 text-slate-300" />
                        </div>
                        <p className="text-sm text-slate-400">لا يوجد سجل فحوصات سابقة للمقارنة.</p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </main>

      {/* Disclaimer */}
      <footer className="max-w-5xl mx-auto px-6 py-12 border-t border-[var(--card-border)] mt-12">
        <div className="bg-blue-50/50 dark:bg-blue-900/10 p-6 rounded-2xl border border-blue-100 dark:border-blue-900/30 flex gap-4 items-start">
          <AlertTriangle className="w-6 h-6 text-blue-600 shrink-0" />
          <p className="text-xs text-blue-800 dark:text-blue-300 leading-relaxed">
            <strong>تنبيه هام:</strong> هذا التطبيق يستخدم الذكاء الاصطناعي لتبسيط المعلومات الطبية فقط. النتائج المقدمة ليست تشخيصاً طبياً ولا تغني عن استشارة الطبيب المختص. لا تقم بتغيير أدويتك أو نظامك العلاجي بناءً على هذه النتائج دون موافقة طبيبك.
          </p>
        </div>
        <div className="mt-12 flex flex-col md:flex-row justify-between items-center gap-6 opacity-40 grayscale">
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-red-500 fill-red-500" />
            <span className="text-sm font-bold tracking-tighter uppercase text-[var(--foreground)]">MedLens AI</span>
          </div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--foreground)]">© 2026 جميع الحقوق محفوظة</p>
        </div>
      </footer>
    </div>
  );
}
