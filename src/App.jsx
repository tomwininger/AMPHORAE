import React, { useState, useMemo, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  Image as ImageIcon,
  Edit3,
  Plus,
  Filter,
  Tag,
  CheckCircle,
  Video,
  FileText,
  ArrowRight,
  Save,
  Trash2,
  LayoutGrid,
  MessageCircle,
  X,
  Copy,
  ChevronRight,
  ChevronLeft,
  Loader2,
  Upload,
  Settings,
  ShieldAlert,
  RefreshCcw,
  Bell
} from 'lucide-react';
import Papa from 'papaparse';

// Firebase Imports (Mandatory for Data Persistence)
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, deleteDoc, onSnapshot, arrayUnion } from 'firebase/firestore';

const isConfigured = typeof __firebase_config !== 'undefined';
let firebaseConfig = { apiKey: "dummy", projectId: "dummy" };
if (isConfigured) {
  try {
    firebaseConfig = typeof __firebase_config === 'string' ? JSON.parse(__firebase_config) : __firebase_config;
  } catch (e) { console.error('Error parsing config', e); }
}
// Initialize Firebase only if config is actually provided, safely bypassing locally
let app, auth, db;
try {
  if (isConfigured) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  }
} catch (error) {
  console.warn("Firebase not configured properly, using mock setup.");
}
const appId = typeof __app_id !== 'undefined' ? __app_id : 'social-manager-app';

// שולח התראה / מייל במידה ויש הגדרה, או פשוט מדפיס וקורא ל-Webhook (למקרה של Make.com/Zapier/Formspree)
const sendEmailNotification = async (campaignTitle, commentText) => {
  try {
    const webhookUrl = "https://hook.eu2.make.com/YOUR_WEBHOOK_URL_HERE"; // להחלפה ב-URL אמיתי של Zapier/Make
    console.log(`📡 מדמה שליחת אימייל לאדמין (דרך Webhook). קמפיין: ${campaignTitle}`);

    // שליחה בסיסית (במידה ותחבר כלי חיצוני)
    // await fetch(webhookUrl, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({
    //     campaign: campaignTitle,
    //     comment: commentText,
    //     date: new Date().toLocaleString('he-IL')
    //   })
    // });
  } catch (error) {
    console.error("Failed to send email notification", error);
  }
};

// הנתונים מהקובץ שהעלית (מעודכנים עם תמונות רלוונטיות)
const INITIAL_CAMPAIGNS = [
  {
    "id": "v6_csv_1",
    "title": "סרטון עזיבת היינן",
    "image": "https://images.unsplash.com/photo-1504196606672-aef5c9cefc92?q=80&w=1000&auto=format&fit=crop",
    "publishDate": "2026-03-12",
    "status": "לא התחיל",
    "type": "אורגני",
    "platforms": [],
    "adType": "ריל",
    "script": "",
    "notes": "",
    "goal": "פורים",
    "clientComment": ""
  },
  {
    "id": "v6_csv_2",
    "title": "פורים 1 - פרסופ מסיבת פורים",
    "image": "https://images.unsplash.com/photo-1559599189-fe84dea4eb79?q=80&w=1000&auto=format&fit=crop",
    "publishDate": "2026-02-22",
    "status": "לא התחיל",
    "type": "אורגני",
    "platforms": [],
    "adType": "ריל",
    "script": "פרסום מסיבת פורים? שוב הזמנה? כבר פורסם",
    "notes": "",
    "goal": "",
    "clientComment": ""
  },
  {
    "id": "v6_csv_3",
    "title": "קמפיין מרץ פורים (1)",
    "image": "https://images.unsplash.com/photo-1584916201218-f4242ceb4809?q=80&w=1000&auto=format&fit=crop",
    "publishDate": "2026-02-22",
    "status": "לא התחיל",
    "type": "אורגני",
    "platforms": [],
    "adType": "ריל",
    "script": "הזמנה להרמת כוסית לחברות - תמונה טובה של המקום _ הזמנה",
    "notes": "",
    "goal": "",
    "clientComment": ""
  },
  {
    "id": "v6_csv_4",
    "title": "קמפיין מרץ פורים (2)",
    "image": "https://images.unsplash.com/photo-1585553616435-2dc0a54e271d?q=80&w=1000&auto=format&fit=crop",
    "publishDate": "2026-02-22",
    "status": "לא התחיל",
    "type": "אורגני",
    "platforms": [],
    "adType": "ריל",
    "script": "",
    "notes": "",
    "goal": "",
    "clientComment": ""
  },
  {
    "id": "v6_csv_5",
    "title": "הרמות כוסית/ 5 יינות",
    "image": "https://images.unsplash.com/photo-1544148103-0773bf10d330?q=80&w=1000&auto=format&fit=crop",
    "publishDate": "2026-03-01",
    "status": "לא התחיל",
    "type": "ממומן",
    "platforms": [
      "Facebook",
      "אינסטגרם"
    ],
    "adType": "פוסט",
    "script": "שוט ראשון: העובדת נכנסת עם חמשת הבקבוקים ואומרת: פסח זה לא הערב לאלתר — אלה 5 היינות שאתם חייבים להכיר לחג 🍷\nשוט שני: העובדת מדברת עלכל  אחד מהיינות. (מחכים מאינפוט של הבקבוקים והפירוט עלייהם) \n\ncta?",
    "notes": "",
    "goal": "",
    "clientComment": ""
  },
  {
    "id": "v6_csv_6",
    "title": "ללא שם",
    "image": "https://images.unsplash.com/photo-1504196606672-aef5c9cefc92?q=80&w=1000&auto=format&fit=crop",
    "publishDate": "",
    "status": "לא התחיל",
    "type": "אורגני",
    "platforms": [],
    "adType": "פוסט",
    "script": "",
    "notes": "",
    "goal": "",
    "clientComment": ""
  },
  {
    "id": "v6_csv_7",
    "title": "פרסום מארז פורים",
    "image": "https://images.unsplash.com/photo-1559599189-fe84dea4eb79?q=80&w=1000&auto=format&fit=crop",
    "publishDate": "2026-02-26",
    "status": "לא התחיל",
    "type": "אורגני",
    "platforms": [],
    "adType": "ריל",
    "script": "",
    "notes": "",
    "goal": "",
    "clientComment": ""
  },
  {
    "id": "v6_csv_8",
    "title": "סיכום פורים באמפורה",
    "image": "https://images.unsplash.com/photo-1584916201218-f4242ceb4809?q=80&w=1000&auto=format&fit=crop",
    "publishDate": "2026-03-08",
    "status": "לא התחיל",
    "type": "אורגני",
    "platforms": [
      "Facebook",
      "אינסטגרם"
    ],
    "adType": "קרוסלה",
    "script": "ביום חמישי חגגנו פורים ביקב באירוע שכולו יין ועוד יין וגם אוכל טוב.\n\nהכוסות התמלאו ביינות הדגל של היקב.\n\nערב של טעמים נכונים.\nאנשים טובים.\nוחגיגה אחת שמרגישה בדיוק כמו שצריך.\n\nתודה שבחרתם להגיע, לטעום, להרים כוס ולהיות חלק מהערב הזה.",
    "notes": "",
    "goal": "",
    "clientComment": ""
  },
  {
    "id": "v6_csv_9",
    "title": "רעיונות לעיצוב שולחן לפי בקבוקי אמפורה",
    "image": "https://images.unsplash.com/photo-1585553616435-2dc0a54e271d?q=80&w=1000&auto=format&fit=crop",
    "publishDate": "2026-03-22",
    "status": "לא התחיל",
    "type": "אורגני",
    "platforms": [
      "Facebook",
      "אינסטגרם"
    ],
    "adType": "ריל",
    "script": "אין לכם רעיון איך לעצב את שולחן החג? תתחילו מהבקבוק. \nקבלו 5 רעיונות לעיצוב שולחן החג: (קרוסלה של השראות לעיצובי שולחנות חג)\nתחרות לעלות סטורי ולתייג אותנו משולחן החג עם יינות של ייקב אמפורה/סמואל והזוכה בשולחן החג היפה ביותר יזכה ביין מתנה\n(ככה אנחנו מקבלים חשיפות אורגניות + תוכן ugc)",
    "notes": "",
    "goal": "",
    "clientComment": ""
  },
  {
    "id": "v6_csv_10",
    "title": "אם אתה אוהב את המשפחה שלך תביא להם יין טוב - אל תצא קמצן",
    "image": "https://images.unsplash.com/photo-1544148103-0773bf10d330?q=80&w=1000&auto=format&fit=crop",
    "publishDate": "2026-03-01",
    "status": "לא התחיל",
    "type": "ממומן",
    "platforms": [
      "Facebook",
      "אינסטגרם"
    ],
    "adType": "ריל",
    "script": "גרסה קצרה\nשוט ראשון תורקים לו תדלת בפנים\nשוט 2 הוא עומד עם הבקבוק מסכן מחוץ לדלת ויש טקסט בולד של יש רגעים שבהם סביר זה לא מספיק החג הזה הולכים על בטוח\nומביאים יין של יקב אמפורה\n\n\nגרסת פילרים\nשוט ראשון תורקים לו תדלת בפנים\nשוט שני רואים אותו עומד מסכן בחוץ voiceover (אתם בטח שואלים למה זרקו אותי מארוחת החג?)\nשוט 3 רואים יד שלו נותנת יין מצונזר ליד של אמא voiceover\nשוט 4 אמא תורקת\nשוט חמש הוא עומד מסכן ויש טקסט כי יש רגעים שבהם סביר זה לא מספיק החג הזה הולכים על בטוח\nומביאים יין של יקב אמפורה",
    "notes": "",
    "goal": "",
    "clientComment": ""
  },
  {
    "id": "v6_csv_11",
    "title": "אם הולך לארוחה אצל ההורים של הבת זוג תשקיע ביין טוב ותשאיר רושם טוב",
    "image": "https://images.unsplash.com/photo-1504196606672-aef5c9cefc92?q=80&w=1000&auto=format&fit=crop",
    "publishDate": "2026-03-01",
    "status": "לא התחיל",
    "type": "ממומן",
    "platforms": [
      "Facebook",
      "אינסטגרם"
    ],
    "adType": "ריל",
    "script": "זוג נכנס לבית ורואים את אבא , הבן מגיש לאבא את הבקבוק , קלוז אפ על הפנים הזעופות של האבא ולאחר מכן וויס אובר עם טקסט\n\n\n\nיש רגעים שבהם 'סביר' זה לא מספיק הפסח הזה הולכים על בטוח ומביאים יין של יקב אמפורה\n\nלרכישת מארזים לחג:",
    "notes": "",
    "goal": "",
    "clientComment": ""
  },
  {
    "id": "v6_csv_12",
    "title": "יין קונים בארגזים / מיקס",
    "image": "https://images.unsplash.com/photo-1559599189-fe84dea4eb79?q=80&w=1000&auto=format&fit=crop",
    "publishDate": "2026-03-01",
    "status": "פורסם",
    "type": "ממומן",
    "platforms": [
      "Facebook",
      "אינסטגרם"
    ],
    "adType": "קרוסלה",
    "script": "יין לחג קונים בארגזים \n הנחה על 6 בקבוקים ויותר\nשיאו של האביב הגיע והטבע חוגג סביבנו, ואין כמו לחגוג עם מגוון יינות שמתאימים לכל \nאווירה. הטיפ שלנו? לשתות עם מי שאוהבים\n\n6 ארגזים -",
    "notes": "כבר באוויר רץ אבל תהיה גרסה חדשה טובה יותר",
    "goal": "",
    "clientComment": ""
  },
  {
    "id": "v6_csv_13",
    "title": "יין קונים בארגזים אורגני",
    "image": "https://images.unsplash.com/photo-1584916201218-f4242ceb4809?q=80&w=1000&auto=format&fit=crop",
    "publishDate": "2026-03-01",
    "status": "לא התחיל",
    "type": "אורגני",
    "platforms": [
      "Facebook",
      "אינסטגרם"
    ],
    "adType": "קרוסלה",
    "script": "יין לחג קונים בארגזים \n הנחה על 6 בקבוקים ויותר\nשיאו של האביב הגיע והטבע חוגג סביבנו, ואין כמו לחגוג עם מגוון יינות שמתאימים לכל \nאווירה. הטיפ שלנו? לשתות עם מי שאוהבים",
    "notes": "",
    "goal": "",
    "clientComment": ""
  },
  {
    "id": "v6_csv_14",
    "title": "יום צילום ביקב",
    "image": "https://images.unsplash.com/photo-1585553616435-2dc0a54e271d?q=80&w=1000&auto=format&fit=crop",
    "publishDate": "2026-02-24",
    "status": "לא התחיל",
    "type": "אורגני",
    "platforms": [],
    "adType": "פוסט",
    "script": "",
    "notes": "",
    "goal": "",
    "clientComment": ""
  },
  {
    "id": "v6_csv_15",
    "title": "איזה יין אתה אתה לפי מאכל חג אהוב",
    "image": "https://images.unsplash.com/photo-1544148103-0773bf10d330?q=80&w=1000&auto=format&fit=crop",
    "publishDate": "2026-03-19",
    "status": "לא התחיל",
    "type": "אורגני",
    "platforms": [
      "Facebook",
      "אינסטגרם"
    ],
    "adType": "ריל",
    "script": "",
    "notes": "",
    "goal": "",
    "clientComment": ""
  },
  {
    "id": "v6_csv_16",
    "title": "אם אתה אוהב את המשפחה שלך תביא להם יין טוב - אל תצא קמצן אורגני",
    "image": "https://images.unsplash.com/photo-1504196606672-aef5c9cefc92?q=80&w=1000&auto=format&fit=crop",
    "publishDate": "2026-03-04",
    "status": "לא התחיל",
    "type": "אורגני",
    "platforms": [
      "Facebook",
      "אינסטגרם"
    ],
    "adType": "ריל",
    "script": "",
    "notes": "",
    "goal": "",
    "clientComment": ""
  },
  {
    "id": "v6_csv_17",
    "title": "אם הולך לארוחה אצל ההורים של הבת זוג תשקיע ביין טוב ותשאיר רושם טוב",
    "image": "https://images.unsplash.com/photo-1559599189-fe84dea4eb79?q=80&w=1000&auto=format&fit=crop",
    "publishDate": "2026-03-16",
    "status": "לא התחיל",
    "type": "אורגני",
    "platforms": [
      "Facebook",
      "אינסטגרם"
    ],
    "adType": "ריל",
    "script": "",
    "notes": "",
    "goal": "",
    "clientComment": ""
  },
  {
    "id": "v6_csv_18",
    "title": "פסח זה סתם תירוץ לשתות הרבה יין",
    "image": "https://images.unsplash.com/photo-1584916201218-f4242ceb4809?q=80&w=1000&auto=format&fit=crop",
    "publishDate": "2026-03-25",
    "status": "לא התחיל",
    "type": "אורגני",
    "platforms": [
      "Facebook",
      "אינסטגרם"
    ],
    "adType": "קרוסלה",
    "script": "פסח זה סתם תירוץ לשתות הרבה יין ועוד איזה יין! (קרסולה שמציגה קצת את יינות)",
    "notes": "",
    "goal": "",
    "clientComment": ""
  },
  {
    "id": "v6_csv_19",
    "title": "איחול חג שמח מיקב אמפורה",
    "image": "https://images.unsplash.com/photo-1585553616435-2dc0a54e271d?q=80&w=1000&auto=format&fit=crop",
    "publishDate": "2026-03-29",
    "status": "לא התחיל",
    "type": "אורגני",
    "platforms": [
      "Facebook",
      "אינסטגרם",
      "לינקדין"
    ],
    "adType": "פוסט",
    "script": "יקב אמפורה מאחל לכם פסח שמח.\nהחירות לבחור איכות.\nהחירות לשתות יין טוב.",
    "notes": "",
    "goal": "",
    "clientComment": ""
  },
  {
    "id": "v6_csv_20",
    "title": "5 יינות שאי אפשר לטעות איתם לפסח",
    "image": "https://images.unsplash.com/photo-1544148103-0773bf10d330?q=80&w=1000&auto=format&fit=crop",
    "publishDate": "2026-03-11",
    "status": "לא התחיל",
    "type": "אורגני",
    "platforms": [
      "Facebook",
      "אינסטגרם"
    ],
    "adType": "ריל",
    "script": "",
    "notes": "",
    "goal": "",
    "clientComment": ""
  }
];

const STATUS_OPTIONS = ["לא התחיל", "בעבודה", "מחכה לאישור", "מוכן לפרסום", "באוויר", "פורסם", "הוקפא"];
const TYPE_OPTIONS = ["אורגני", "ממומן"];
const AD_TYPE_OPTIONS = ["פוסט", "ריל", "סטורי", "קרוסלה", "וידאו ארוך"];
const PLATFORM_OPTIONS = ["Facebook", "Instagram", "TikTok", "LinkedIn", "YouTube"];

export default function App() {
  const [user, setUser] = useState(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dbSeeded, setDbSeeded] = useState(false);

  const [currentView, setCurrentView] = useState('dashboard'); // 'dashboard', 'editor'
  const [selectedCampaignId, setSelectedCampaignId] = useState(null);
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterMonth, setFilterMonth] = useState('2'); // Default to March

  // "guest" | "admin_login" | "admin"
  const [authMode, setAuthMode] = useState('guest');
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const isAdmin = authMode === 'admin';

  // Firebase Auth Setup
  useEffect(() => {
    if (!isConfigured) {
      setIsAuthChecking(false);
      return;
    }
    const initAuth = async () => {
      try {
        await signInAnonymously(auth);
      } catch (err) {
        console.error("Auth error", err);
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setIsAuthChecking(false);
    });
    return () => unsubscribe();
  }, []);

  // Firebase & Local Data Fetching
  useEffect(() => {
    if (isAuthChecking) return;
    if (!user) {
      setLoading(false);
      return;
    }

    if (!isConfigured) {
      // LOCAL FALLBACK
      const saved = localStorage.getItem('local_campaigns');
      if (saved) {
        setCampaigns(JSON.parse(saved).sort((a, b) => new Date(a.publishDate) - new Date(b.publishDate)));
      } else {
        setCampaigns([...INITIAL_CAMPAIGNS].sort((a, b) => new Date(a.publishDate) - new Date(b.publishDate)));
        localStorage.setItem('local_campaigns', JSON.stringify(INITIAL_CAMPAIGNS));
      }
      setLoading(false);
      return;
    }

    const campaignsRef = collection(db, 'workspaces', 'amphorae_main', 'campaigns');

    const unsubscribe = onSnapshot(campaignsRef, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      // הזרקת נתונים אם חסרים הקמפיינים המעודכנים של גרסה אחרונה
      if (!data.some(c => c.id === "v6_csv_1") && !dbSeeded) {
        setDbSeeded(true); // Prevent infinite seeding loop
        INITIAL_CAMPAIGNS.forEach(async (camp) => {
          try {
            await setDoc(doc(campaignsRef, camp.id), camp);
          } catch (e) { console.error("Error seeding doc", e); }
        });
      } else {
        setCampaigns(data.sort((a, b) => new Date(a.publishDate) - new Date(b.publishDate)));
        setLoading(false);
      }
    }, (error) => {
      console.error("Error fetching campaigns:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user, isAuthChecking, dbSeeded]);

  const handleSaveCampaign = async (campaignData) => {
    if (!user) return;

    if (!isAdmin) {
      // אם אורח - אנחנו שומרים רק את שדה ההערה!
      const currentCamp = campaigns.find(c => c.id === campaignData.id);
      if (currentCamp) {
        const newCommentObj = { text: campaignData.clientComment, date: new Date().toISOString(), author: 'לקוח (אורח)' };
        if (!isConfigured) {
          let newCampaigns = [...campaigns];
          let i = newCampaigns.findIndex(c => c.id === campaignData.id);
          newCampaigns[i] = {
            ...currentCamp,
            clientComment: campaignData.clientComment,
            comments: [...(currentCamp.comments || []), newCommentObj]
          };
          setCampaigns(newCampaigns);
          localStorage.setItem('local_campaigns', JSON.stringify(newCampaigns));
          alert("התגובה נשלחה ושמורה בהצלחה!");
          sendEmailNotification(currentCamp.title, campaignData.clientComment);
          setCurrentView('dashboard');
          return;
        }
        try {
          await setDoc(doc(db, 'workspaces', 'amphorae_main', 'campaigns', campaignData.id), {
            clientComment: campaignData.clientComment,
            comments: arrayUnion(newCommentObj)
          }, { merge: true });
          alert("התגובה נשלחה ושמורה בהצלחה!");
          sendEmailNotification(currentCamp.title, campaignData.clientComment);
          setCurrentView('dashboard');
        } catch (e) { console.error("Error saving comment:", e); }
      }
      return;
    }

    const isNew = !campaignData.id;
    const docId = isNew ? `camp_${Date.now()}` : campaignData.id;
    const payload = { ...campaignData, id: docId };

    if (!isConfigured) {
      let newCampaigns = [...campaigns];
      let i = newCampaigns.findIndex(c => c.id === docId);
      if (i >= 0) newCampaigns[i] = payload;
      else newCampaigns.push(payload);
      setCampaigns(newCampaigns);
      localStorage.setItem('local_campaigns', JSON.stringify(newCampaigns));
      setCurrentView('dashboard');
      return;
    }

    try {
      await setDoc(doc(db, 'workspaces', 'amphorae_main', 'campaigns', docId), payload);
      setCurrentView('dashboard');
    } catch (e) {
      console.error("Error saving campaign:", e);
    }
  };

  const handleUpdateComment = async (id, payload, isThreadArray = false) => {
    if (!user) return;

    if (!isConfigured) {
      const idx = campaigns.findIndex(c => c.id === id);
      if (idx !== -1) {
        let updated = [...campaigns];
        if (isThreadArray) updated[idx] = { ...updated[idx], comments: payload };
        else updated[idx] = { ...updated[idx], clientComment: payload };
        setCampaigns(updated);
        localStorage.setItem('local_campaigns', JSON.stringify(updated));
      }
      return;
    }

    try {
      const updateData = isThreadArray ? { comments: payload } : { clientComment: payload };
      await setDoc(
        doc(db, 'workspaces', 'amphorae_main', 'campaigns', id),
        updateData,
        { merge: true }
      );
      // שלח התראה אם מי שהגיב הוא לא מנהל (כלומר האורח)
      if (!isAdmin) {
        const currentCamp = campaigns.find(c => c.id === id);
        const title = currentCamp?.title || 'ללא שם';
        const latestCommentStr = isThreadArray && Array.isArray(payload) && payload.length > 0
          ? payload[payload.length - 1].text
          : (typeof payload === 'string' ? payload : 'תגובה נשלחה');
        sendEmailNotification(title, latestCommentStr);
      }
    } catch (e) {
      console.error("Error updating comment:", e);
    }
  };

  const handleQuickStatusChange = async (id, newStatus) => {
    if (!isConfigured) {
      const idx = campaigns.findIndex(c => c.id === id);
      if (idx !== -1) {
        let updated = [...campaigns];
        updated[idx] = { ...updated[idx], status: newStatus };
        setCampaigns(updated);
        localStorage.setItem('local_campaigns', JSON.stringify(updated));
      }
      return;
    }
    try {
      await setDoc(doc(db, 'workspaces', 'amphorae_main', 'campaigns', id), { status: newStatus }, { merge: true });
    } catch (e) {
      console.error("Error Quick Status Change:", e);
    }
  };

  const subscribeToNotifications = async (id) => {
    if (!user || !user.email) return;
    try {
      await setDoc(
        doc(db, 'workspaces', 'amphorae_main', 'campaigns', id),
        { subscribers: arrayUnion(user.email) },
        { merge: true }
      );
    } catch (e) { console.error("Error Subscribing", e); }
  }

  const handleDeleteCampaign = async (id) => {
    if (!user) return;

    if (!isConfigured) {
      const updated = campaigns.map(c => c.id === id ? { ...c, archived: true } : c);
      setCampaigns(updated);
      localStorage.setItem('local_campaigns', JSON.stringify(updated));
      setCurrentView('dashboard');
      return;
    }

    try {
      // Soft delete (archive) instead of hard delete, preventing INITIAL_CAMPAIGNS from re-seeding
      await setDoc(doc(db, 'workspaces', 'amphorae_main', 'campaigns', id), { archived: true }, { merge: true });
      setCurrentView('dashboard');
    } catch (e) {
      console.error("Error archiving campaign:", e);
    }
  };

  const handleDuplicateCampaign = async (campaign) => {
    if (!user) return;
    const { id, archived, ...rest } = campaign;
    const duplicatedPayload = {
      ...rest,
      status: 'מחכה לאישור',
      title: `${campaign.title || 'קמפיין ללא שם'} (עותק)`
    };
    await handleSaveCampaign(duplicatedPayload);
  };

  const handleBulkUpload = async (campaignsList) => {
    if (!user) return;

    if (!isConfigured) {
      let current = [...campaigns];
      campaignsList.forEach(camp => {
        const idx = current.findIndex(c => c.id === camp.id);
        if (idx !== -1) current[idx] = { ...current[idx], ...camp };
        else current.push(camp);
      });
      setCampaigns(current);
      localStorage.setItem('local_campaigns', JSON.stringify(current));
      return;
    }

    try {
      const promises = campaignsList.map(camp =>
        setDoc(doc(db, 'workspaces', 'amphorae_main', 'campaigns', camp.id || `camp_${Date.now()}_${Math.random()}`), camp, { merge: true })
      );
      await Promise.all(promises);
    } catch (e) {
      console.error("Error bulk uploading campaigns:", e);
    }
  };

  const handleBulkAdminAction = async (actionType) => {
    if (!user || !isAdmin) return;

    let updatedCampaigns = [...campaigns];
    const promises = [];

    if (actionType === 'reset_status') {
      if (!confirm('האם אתה בטוח שברצונך לאפס את הסטטוס של כל הקמפיינים פעילים ל-"מחכה לאישור"?')) return;
      updatedCampaigns = updatedCampaigns.map(c => {
        if (c.archived) return c;
        const updated = { ...c, status: 'מחכה לאישור' };
        if (isConfigured) promises.push(setDoc(doc(db, 'workspaces', 'amphorae_main', 'campaigns', c.id), { status: 'מחכה לאישור' }, { merge: true }));
        return updated;
      });
    } else if (actionType === 'set_ready') {
      if (!confirm('האם לאשר את כל הקמפיינים הפעילים ולשנות את הסטטוס ל-"מוכן לפרסום"?')) return;
      updatedCampaigns = updatedCampaigns.map(c => {
        if (c.archived) return c;
        const updated = { ...c, status: 'מוכן לפרסום' };
        if (isConfigured) promises.push(setDoc(doc(db, 'workspaces', 'amphorae_main', 'campaigns', c.id), { status: 'מוכן לפרסום' }, { merge: true }));
        return updated;
      });
    } else if (actionType === 'clear_comments') {
      if (!confirm('האם לאפס ולמחוק את כל ההערות והתגובות שנרשמו מכל הלקוחות בכל הכרטיסיות? (פעולה זו אינה ניתנת לביטול)')) return;
      updatedCampaigns = updatedCampaigns.map(c => {
        if (c.archived) return c;
        const updated = { ...c, clientComment: '', comments: [] };
        if (isConfigured) promises.push(setDoc(doc(db, 'workspaces', 'amphorae_main', 'campaigns', c.id), { clientComment: '', comments: [] }, { merge: true }));
        return updated;
      });
    } else if (actionType === 'archive_all') {
      if (!confirm('אזהרה חמורה: פעולה זו תעביר את כל הקמפיינים שלך בלוח הנוכחי לארכיון ותרוקן את הלוח! האם להמשיך?')) return;
      updatedCampaigns = updatedCampaigns.map(c => {
        if (c.archived) return c;
        const updated = { ...c, archived: true };
        if (isConfigured) promises.push(setDoc(doc(db, 'workspaces', 'amphorae_main', 'campaigns', c.id), { archived: true }, { merge: true }));
        return updated;
      });
    }

    if (!isConfigured) {
      setCampaigns(updatedCampaigns);
      localStorage.setItem('local_campaigns', JSON.stringify(updatedCampaigns));
    } else {
      try {
        await Promise.all(promises);
        alert('פעולת הניהול בוצעה בהצלחה על כלל הקמפיינים בלוח.');
      } catch (e) {
        console.error("Error bulk updating", e);
        alert('חלה שגיאה בביצוע הפעולה.');
      }
    }
  };

  const openEditor = (id = null) => {
    setSelectedCampaignId(id);
    setCurrentView('editor');
  };

  const filteredCampaigns = useMemo(() => {
    let result = campaigns.filter(c => !c.archived);
    if (filterStatus !== 'All') {
      result = result.filter(c => c.status === filterStatus);
    }
    // מיון לפי תאריך – הקרוב ביותר למעלה, ואלו ללא תאריך בסוף
    result.sort((a, b) => {
      const tA = a.publishDate ? new Date(a.publishDate).getTime() : Infinity;
      const tB = b.publishDate ? new Date(b.publishDate).getTime() : Infinity;
      return tA - tB;
    });
    return result;
  }, [campaigns, filterStatus]);

  if (isAuthChecking || loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center" dir="rtl">
        <Loader2 className="w-12 h-12 text-rose-600 animate-spin mb-4" />
        <h2 className="text-xl font-bold text-slate-800">טוען נתונים מהענן...</h2>
      </div>
    );
  }

  if (authMode === 'admin_login') {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 relative" dir="rtl">
        <img src="/logo.svg" alt="Beyond Creator Logo" className="absolute top-6 right-6 h-[32px] object-contain opacity-90" onError={(e) => e.target.style.display = 'none'} />
        <button className="absolute top-6 left-6 text-slate-500 hover:text-slate-900 font-medium" onClick={() => setAuthMode('guest')}>
          חזרה לתצוגת אורח
        </button>

        <div className="bg-white p-8 rounded-3xl shadow-xl max-w-sm w-full text-center border border-slate-100">
          <div className="bg-rose-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
            <Video className="w-8 h-8 text-rose-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">גישת עריכה</h1>
          <p className="text-slate-500 mb-8 font-medium text-sm px-4">הקלד סיסמה כדי לקבל אפשרות לערוך קמפיינים</p>

          <input
            type="password"
            value={passwordInput}
            onChange={(e) => {
              setPasswordInput(e.target.value);
              setPasswordError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (passwordInput === 'beyond') setAuthMode('admin');
                else setPasswordError('סיסמה שגויה');
              }
            }}
            placeholder="סיסמה"
            className="w-full p-3 mb-2 bg-slate-50 border border-slate-300 rounded-xl text-center focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {passwordError && <p className="text-xs text-rose-500 mb-4">{passwordError}</p>}

          <button
            onClick={() => {
              if (passwordInput === 'beyond') setAuthMode('admin');
              else setPasswordError('סיסמה שגויה');
            }}
            className={`w-full flex items-center justify-center gap-3 bg-indigo-600 hover:bg-indigo-700 text-white py-3.5 px-4 rounded-xl font-bold text-base transition-all shadow-md mt-4`}
          >
            התחבר
          </button>
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 font-sans text-slate-800 pb-12">
      {/* Top Navigation */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setCurrentView('dashboard')}>
            <div className="bg-rose-600 p-2 rounded-lg shadow-sm">
              <Video className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight text-slate-900">ניהול סושיאל <span className="text-rose-600 font-normal">PRO</span></span>
          </div>

          <div className="flex items-center gap-6">
            {currentView === 'dashboard' && isAdmin && (
              <button
                onClick={() => openEditor()}
                className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg transition-colors font-medium text-sm shadow-sm"
              >
                <Plus className="w-4 h-4" />
                קמפיין חדש
              </button>
            )}
            <div className="flex items-center gap-3 border-r pr-4 border-slate-200">
              <span className="text-sm font-semibold text-slate-600 leading-tight">
                {isAdmin ? 'מנהל' : 'אורח'}
              </span>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isAdmin ? 'bg-rose-100' : 'bg-indigo-100'}`}>
                <Video className={`w-4 h-4 ${isAdmin ? 'text-rose-600' : 'text-indigo-600'}`} />
              </div>
              {!isAdmin ? (
                <button onClick={() => setAuthMode('admin_login')} className="text-xs mr-2 text-indigo-600 font-medium hover:underline">עריכה</button>
              ) : (
                <button onClick={() => { setAuthMode('guest'); setPasswordInput(''); }} className="text-xs mr-2 text-rose-600 font-medium hover:underline">התנתק</button>
              )}
            </div>
            {/* Logo at the left side */}
            <img src="/logo.svg" alt="Beyond" className="h-[28px] object-contain hidden sm:block" onError={(e) => { e.target.style.display = 'none' }} />
          </div>
        </div>
      </nav>

      <main className="max-w-[100rem] mx-auto px-4 sm:px-6 lg:px-8 py-8 relative">
        {/* Dashboard Main Area - always full width but no longer pushed aside */}
        <div className="w-full transition-all duration-300">
          <Dashboard
            campaigns={filteredCampaigns}
            onEdit={openEditor} // Allow guests to click to view
            onDelete={isAdmin ? handleDeleteCampaign : null}
            onDuplicate={isAdmin ? handleDuplicateCampaign : null}
            onQuickStatusChange={handleQuickStatusChange}
            onBulkAdminAction={isAdmin ? handleBulkAdminAction : null}
            filterStatus={filterStatus}
            setFilterStatus={setFilterStatus}
            filterMonth={filterMonth}
            setFilterMonth={setFilterMonth}
            totalCampaigns={campaigns.length}
            onUpdateComment={handleUpdateComment}
            onBulkUpload={handleBulkUpload}
            isAdmin={isAdmin}
            currentUser={user}
            onSubscribeUser={subscribeToNotifications}
          />
        </div>

        {/* Editor Side Panel (Fixed Drawer Overlay) */}
        {currentView === 'editor' && (
          <div className="fixed inset-0 z-50 flex justify-start">
            {/* Backdrop */}
            <div
              className="absolute inset-0 bg-slate-900/30 backdrop-blur-sm transition-opacity animate-in fade-in duration-300"
              onClick={() => setCurrentView('dashboard')}
            />
            {/* Drawer Panel */}
            <div className="relative w-full md:w-[600px] lg:w-[800px] shadow-2xl flex flex-col h-full bg-white overflow-y-auto custom-scrollbar animate-in slide-in-from-right-full duration-500 z-10 border-l border-slate-200">
              <CampaignEditor
                campaign={campaigns.find(c => c.id === selectedCampaignId)}
                onSave={handleSaveCampaign}
                onCancel={() => setCurrentView('dashboard')}
                onDelete={selectedCampaignId ? () => handleDeleteCampaign(selectedCampaignId) : null}
                isAdmin={isAdmin}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

// --- Dashboard Component ---
function Dashboard({ campaigns, onEdit, onDelete, onDuplicate, onQuickStatusChange, onBulkAdminAction, filterStatus, setFilterStatus, filterMonth, setFilterMonth, totalCampaigns, onUpdateComment, onBulkUpload, isAdmin, currentUser, onSubscribeUser }) {
  const [displayMode, setDisplayMode] = useState('grid'); // Default to cards/grid
  const [commentModalData, setCommentModalData] = useState(null); // { id, title, existingComments, text }
  const [showAdminDropdown, setShowAdminDropdown] = useState(false);
  const [wantEmail, setWantEmail] = useState(true);
  const fileInputRef = React.useRef(null);

  const gridCampaigns = useMemo(() => {
    if (filterMonth === 'All') return campaigns;
    return campaigns.filter(c => {
      if (!c.publishDate) return false;
      const d = new Date(c.publishDate);
      if (!isNaN(d)) return d.getMonth().toString() === filterMonth;
      return false;
    });
  }, [campaigns, filterMonth]);

  const [showNotifications, setShowNotifications] = useState(false);

  const recentComments = useMemo(() => {
    let all = [];
    campaigns.forEach(c => {
      if (c.clientComment && (!c.comments || c.comments.length === 0)) {
        all.push({
          campaignId: c.id,
          campaignTitle: c.title,
          text: c.clientComment,
          date: new Date(2000, 0, 1).toISOString(), // ישן, ללא תאריך ספציפי
          author: 'לקוח'
        });
      }
      if (c.comments && Array.isArray(c.comments)) {
        c.comments.forEach(cm => {
          all.push({
            campaignId: c.id,
            campaignTitle: c.title,
            text: cm.text,
            date: cm.date,
            author: cm.author || 'לקוח'
          });
        });
      }
    });
    return all.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 30);
  }, [campaigns]);

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const newCampaigns = results.data.map(row => ({
          id: row.id || `csv_${Date.now()}_${Math.random()}`,
          title: row.title || row['שם הקמפיין'] || row.Name || 'ללא שם',
          image: row.image || row.Image || row['תמונה'] || '',
          publishDate: row.publishDate || row['תאריך יעד'] || row.Date || '',
          status: row.status || row['סטטוס'] || row.Status || 'לא התחיל',
          type: row.type || row['סוג'] || row.Type || 'אורגני',
          platforms: row.platforms ? row.platforms.split(',').map(s => s.trim()) : (row['פלטפורמות'] ? row['פלטפורמות'].split(',').map(s => s.trim()) : []),
          adType: row.adType || row['פורמט'] || row.Format || 'פוסט',
          script: row.script || row['קופירייטינג / תסריט'] || row.Script || '',
          notes: row.notes || row['הערות'] || row.Notes || '',
          goal: row.goal || row['הנעה לפעולה'] || row.Goal || '',
          clientComment: row.clientComment || row['תגובת לקוח'] || ''
        }));
        onBulkUpload(newCampaigns);
      }
    });
    event.target.value = null;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "פורסם": return "bg-green-100 text-green-800 border-green-200";
      case "באוויר": return "bg-blue-100 text-blue-800 border-blue-200";
      case "מוכן לפרסום": return "bg-teal-100 text-teal-800 border-teal-200";
      case "מחכה לאישור": return "bg-purple-100 text-purple-800 border-purple-200";
      case "בעבודה": return "bg-amber-100 text-amber-800 border-amber-200";
      case "הוקפא": return "bg-red-100 text-red-800 border-red-200";
      case "לא התחיל": return "bg-slate-100 text-slate-800 border-slate-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
            סקירת קמפיינים
            {Object.entries((displayMode === 'grid' ? gridCampaigns : campaigns).reduce((acc, c) => {
              if (c.publishDate) {
                const d = new Date(c.publishDate);
                if (!isNaN(d)) {
                  const m = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"][d.getMonth()];
                  acc[m] = (acc[m] || 0) + 1;
                }
              }
              return acc;
            }, {})).sort((a, b) => b[1] - a[1]).slice(0, 1).map(([m, count]) => (
              <span key={m} className="text-xs bg-rose-100 text-rose-700 px-3 py-1 rounded-full font-semibold border border-rose-200">
                ⭐ קמפיינים {m}: {count}
              </span>
            ))}
          </h1>
          <p className="text-slate-500 text-sm mt-1">מנהל ועוקב אחר {campaigns.length} קמפיינים פעילים.</p>
        </div>

        <div className="flex items-center gap-3">
          {/* תצוגה: גריד / יומן */}
          <div className="flex bg-slate-200 p-1 rounded-lg">
            <button
              onClick={() => setDisplayMode('grid')}
              className={`p-1.5 rounded-md transition-colors ${displayMode === 'grid' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
              title="תצוגת כרטיסיות"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setDisplayMode('calendar')}
              className={`p-1.5 rounded-md transition-colors ${displayMode === 'calendar' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500 hover:text-slate-700'}`}
              title="תצוגת יומן"
            >
              <CalendarIcon className="w-4 h-4" />
            </button>
          </div>

          <div className="h-6 w-px bg-slate-300"></div>

          <div className="flex items-center gap-2 bg-white p-1 rounded-lg shadow-sm border border-slate-200">
            <Filter className="w-4 h-4 text-slate-400 mr-2" />
            <select
              className="bg-transparent border-none text-sm focus:ring-0 outline-none pr-8 py-1.5 cursor-pointer font-medium"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="All">כל הסטטוסים</option>
              {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>

            <div className="w-px h-4 bg-slate-300 mx-1"></div>
            <select
              className="bg-transparent border-none text-sm focus:ring-0 outline-none px-2 py-1.5 cursor-pointer font-medium"
              value={filterMonth}
              onChange={(e) => setFilterMonth(e.target.value)}
            >
              <option value="All">כל החודשים</option>
              {['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'].map((m, i) => (
                <option key={m} value={i.toString()}>{m}</option>
              ))}
            </select>
          </div>

          <div className="h-6 w-px bg-slate-300 hidden sm:block"></div>

          {isAdmin && (
            <div className="flex items-center gap-2 relative">
              <input type="file" accept=".csv" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 px-3 py-1.5 rounded-lg transition-colors font-medium text-sm shadow-sm"
              >
                <Upload className="w-4 h-4" />
                <span className="hidden sm:inline">יבוא מ-CSV</span>
              </button>

              {/* Admin Notifications Button */}
              <div className="relative">
                <button
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="p-1.5 text-slate-500 hover:text-slate-900 bg-white rounded-lg shadow-sm border border-slate-200"
                  title="התראות ותגובות אחרונות"
                >
                  <Bell className="w-5 h-5" />
                  {recentComments.length > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
                    </span>
                  )}
                </button>
                {showNotifications && (
                  <div className="absolute top-12 left-0 mt-2 w-72 sm:w-80 bg-white border border-slate-200 rounded-xl shadow-2xl z-[100] overflow-hidden">
                    <div className="bg-slate-50 px-4 py-3 border-b border-slate-100 flex justify-between items-center">
                      <span className="font-bold text-slate-800 text-sm">הערות ותגובות אחרונות</span>
                      <X className="w-4 h-4 text-slate-400 cursor-pointer hover:text-rose-500" onClick={() => setShowNotifications(false)} />
                    </div>
                    <div className="max-h-96 overflow-y-auto p-2 scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
                      {recentComments.length === 0 ? <div className="p-4 text-center text-sm text-slate-500">אין תגובות חדשות</div> :
                        recentComments.map((cm, idx) => (
                          <div key={idx} className="p-3 border-b border-slate-50 last:border-0 hover:bg-slate-50 rounded-lg cursor-pointer transition-colors" onClick={() => { setShowNotifications(false); onEdit && onEdit(cm.campaignId); }}>
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-bold text-indigo-600 line-clamp-1 flex-1 ml-2">{cm.campaignTitle}</span>
                              {new Date(cm.date).getFullYear() > 2000 && (
                                <span className="text-[10px] text-slate-400 shrink-0">
                                  {new Date(cm.date).toLocaleDateString('he-IL')} {new Date(cm.date).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              )}
                            </div>
                            <div className="text-sm text-slate-700 line-clamp-3 leading-snug">{cm.text}</div>
                            <div className="text-[10px] text-slate-500 mt-1 font-medium bg-slate-100 px-2 py-0.5 rounded inline-block">נכתב ע"י: {cm.author}</div>
                          </div>
                        ))
                      }
                    </div>
                  </div>
                )}
              </div>

              {/* Admin Panel Button */}
              <button
                onClick={() => setShowAdminDropdown(!showAdminDropdown)}
                className="flex items-center gap-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-3 py-1.5 rounded-lg transition-colors font-medium text-sm shadow-sm"
              >
                <ShieldAlert className="w-4 h-4" />
                <span className="hidden lg:inline">פעולות גורפות ללוח</span>
              </button>

              {showAdminDropdown && (
                <div className="absolute top-12 left-0 w-64 bg-white shadow-xl border border-slate-200 rounded-lg p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                  <h4 className="text-xs font-bold text-slate-500 uppercase px-2 py-1 mb-1">פעולות גורפות:</h4>
                  <button
                    onClick={() => { setShowAdminDropdown(false); onBulkAdminAction('reset_status'); }}
                    className="w-full text-right flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-md transition-colors"
                  >
                    <RefreshCcw className="w-4 h-4 opacity-70" />
                    איפוס סטטוס להכל מחדש
                  </button>
                  <button
                    onClick={() => { setShowAdminDropdown(false); onBulkAdminAction('set_ready'); }}
                    className="w-full text-right flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-md transition-colors"
                  >
                    <CheckCircle className="w-4 h-4 opacity-70 text-emerald-600" />
                    אישור גורף לכל הלוח
                  </button>
                  <button
                    onClick={() => { setShowAdminDropdown(false); onBulkAdminAction('clear_comments'); }}
                    className="w-full text-right flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-md transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 opacity-70 text-rose-500" />
                    מחיקת כל ההערות מכל הכרטיסיות
                  </button>
                  <div className="h-px bg-slate-100 my-1"></div>
                  <button
                    onClick={() => { setShowAdminDropdown(false); onBulkAdminAction('archive_all'); }}
                    className="w-full text-right flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-md transition-colors font-bold"
                  >
                    <Trash2 className="w-4 h-4 opacity-70" />
                    ריקון כל הכרטיסיות
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {displayMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {gridCampaigns.map(campaign => {
            return (
              <div
                key={campaign.id}
                className={`group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm transition-all flex flex-col relative hover:shadow-md`}
              >
                {/* Thumbnail Header */}
                <div
                  className={`h-48 w-full relative bg-slate-100 overflow-hidden ${onEdit ? 'cursor-pointer' : ''}`}
                  onClick={() => onEdit && onEdit(campaign.id)}
                >
                  {campaign.image ? (
                    <img src={campaign.image} alt={campaign.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-300">
                      <ImageIcon className="w-12 h-12" />
                    </div>
                  )}
                  <div className="absolute top-3 right-3 flex gap-2">
                    <span className={`px-2.5 py-1 text-xs font-semibold rounded-full border shadow-sm backdrop-blur-md bg-white/90 ${getStatusColor(campaign.status)}`}>
                      {campaign.status}
                    </span>
                  </div>
                  {(onDelete || onDuplicate) && (
                    <div className="absolute top-3 left-3 flex gap-2">
                      {onDuplicate && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDuplicate(campaign);
                          }}
                          className="p-1.5 bg-white/90 shadow-sm backdrop-blur-md text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          title="שכפל קמפיין"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                      )}
                      {onDelete && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (confirm('האם אתה בטוח שברצונך למחוק קמפיין זה לצמיתות?')) onDelete(campaign.id);
                          }}
                          className="p-1.5 bg-white/90 shadow-sm backdrop-blur-md text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="מחק קמפיין"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Card Content */}
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex justify-between items-start mb-2">
                    <h3
                      className={`font-bold text-lg text-slate-900 line-clamp-1 transition-colors ${onEdit ? 'cursor-pointer hover:text-rose-600' : ''}`}
                      onClick={() => onEdit && onEdit(campaign.id)}
                    >
                      {campaign.title || 'קמפיין ללא שם'}
                    </h3>

                    {/* בועת תגובת לקוח */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        const legacyObj = campaign.clientComment ? [{ text: campaign.clientComment, date: new Date().toISOString(), author: 'תגובה' }] : [];
                        const existingComments = campaign.comments || legacyObj;
                        setCommentModalData({ id: campaign.id, title: campaign.title, comments: existingComments, text: "" });
                      }}
                      className={`relative p-2 rounded-full transition-colors flex-shrink-0 ${((campaign.comments && campaign.comments.length > 0) || campaign.clientComment) ? 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100' : 'bg-slate-50 text-slate-400 hover:bg-slate-100 hover:text-slate-600'
                        }`}
                      title="שרשור תגובות"
                    >
                      <MessageCircle className="w-5 h-5" />
                      {((campaign.comments && campaign.comments.length > 0) || campaign.clientComment) && (
                        <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-rose-500 border-2 border-white rounded-full"></span>
                      )}
                    </button>
                  </div>

                  <div className={`flex items-center gap-4 text-sm text-slate-500 mb-4 ${onEdit ? 'cursor-pointer' : ''}`} onClick={() => onEdit && onEdit(campaign.id)}>
                    <div className="flex items-center gap-1.5">
                      <CalendarIcon className="w-4 h-4" />
                      <span>{campaign.publishDate ? new Date(campaign.publishDate).toLocaleDateString('he-IL') : 'אין תאריך'}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Tag className="w-4 h-4" />
                      <span className={campaign.type === 'ממומן' ? 'text-rose-600 font-medium' : 'text-blue-600 font-medium'}>
                        {campaign.type || 'לא מוגדר'}
                      </span>
                    </div>
                  </div>

                  {/* הצצה לתסריט */}
                  {campaign.script && (
                    <div className={`mb-4 ${onEdit ? 'cursor-pointer' : ''}`} onClick={() => onEdit && onEdit(campaign.id)}>
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <FileText className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-xs font-bold text-slate-500">הצצה לתסריט:</span>
                      </div>
                      <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-100" title={campaign.script}>
                        {campaign.script}
                      </p>
                    </div>
                  )}

                  <div className={`mt-auto pt-4 border-t border-slate-100 flex items-center justify-between ${onEdit ? 'cursor-pointer' : ''}`} onClick={() => onEdit && onEdit(campaign.id)}>
                    <div className="flex flex-wrap gap-1">
                      {(campaign.platforms || []).slice(0, 3).map(p => (
                        <span key={p} className="text-[10px] uppercase font-bold tracking-wider bg-slate-100 text-slate-600 px-2 py-1 rounded-md">
                          {p}
                        </span>
                      ))}
                    </div>
                    <span className="text-xs bg-slate-800 text-white px-2 py-1 rounded-md font-medium">
                      {campaign.adType || 'כללי'}
                    </span>
                  </div>
                </div>

                {/* Guest Action Buttons */}
                <div className="bg-slate-50 border-t border-slate-100 p-3 flex items-center justify-between gap-2 mt-auto">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirm('האם אתה בטוח שברצונך לאשר פרסום זה?')) {
                        onQuickStatusChange(campaign.id, 'מוכן לפרסום');
                      }
                    }}
                    className="flex-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-xs font-bold py-2 rounded-lg transition-colors flex justify-center items-center gap-1"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    לאשר
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      const legacyObj = campaign.clientComment ? [{ text: campaign.clientComment, date: new Date().toISOString(), author: 'תגובה' }] : [];
                      const existingComments = campaign.comments || legacyObj;
                      setCommentModalData({ id: campaign.id, title: campaign.title, comments: existingComments, text: "" });
                    }}
                    className="flex-1 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold py-2 rounded-lg transition-colors flex justify-center items-center gap-1 shadow-sm"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    הערה/לדחות
                  </button>
                </div>
              </div>
            );
          })}

          {campaigns.length === 0 && (
            <div className="col-span-full py-12 flex flex-col items-center justify-center text-center bg-white rounded-2xl border border-dashed border-slate-300">
              <div className="bg-slate-50 p-4 rounded-full mb-4">
                <FileText className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">לא נמצאו קמפיינים</h3>
              <p className="text-slate-500 mt-1">נסה לשנות את הסינון או הוסף קמפיין חדש.</p>
              <button
                onClick={() => onEdit()}
                className="mt-6 flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-lg font-medium text-sm"
              >
                <Plus className="w-4 h-4" />
                צור קמפיין ראשון
              </button>
            </div>
          )}
        </div>
      ) : (
        <CalendarView
          campaigns={campaigns}
          onEdit={onEdit}
          onDelete={onDelete}
          onDuplicate={onDuplicate}
          getStatusColor={getStatusColor}
          filterMonth={filterMonth}
          setFilterMonth={setFilterMonth}
          onQuickStatusChange={onQuickStatusChange}
          onOpenComment={(data) => setCommentModalData(data)}
        />
      )}

      {/* מודאל תגובת לקוח (שרשור) */}
      {commentModalData && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-indigo-600 p-4 text-white flex justify-between items-center">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-5 h-5" />
                <h3 className="font-bold">שרשור הערות לקוח / צוות</h3>
              </div>
              <button onClick={() => setCommentModalData(null)} className="text-white/80 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 flex flex-col max-h-[70vh]">
              <p className="text-sm text-slate-500 mb-3">קמפיין: <span className="font-medium text-slate-900">{commentModalData.title}</span></p>

              <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-1 min-h-[150px]">
                {commentModalData.comments.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-slate-400 text-sm italic">
                    אין תגובות בשרשור זה. תהיה הראשון להגיב!
                  </div>
                ) : (
                  commentModalData.comments.map((c, i) => (
                    <div key={i} className="bg-slate-100 p-3 rounded-lg text-sm text-slate-700 flex gap-3">
                      {c.photoURL ? (
                        <img src={c.photoURL} alt="Avatar" className="w-8 h-8 rounded-full flex-shrink-0" />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-slate-300 flex-shrink-0"></div>
                      )}
                      <div>
                        <div className="font-semibold text-xs text-indigo-700 mb-1">
                          {c.author || 'אורח'} • <span className="text-slate-500 font-normal">{new Date(c.date).toLocaleDateString('he-IL')} {new Date(c.date).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <div className="whitespace-pre-wrap">{c.text}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <textarea
                value={commentModalData.text}
                onChange={(e) => setCommentModalData({ ...commentModalData, text: e.target.value })}
                placeholder="הוסף הערה חדשה לשרשור..."
                className="w-full min-h-[80px] p-3 mb-3 bg-white border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-y"
              />
              <label className="flex items-center gap-2 text-xs text-slate-600 mb-4 cursor-pointer select-none">
                <input type="checkbox" checked={wantEmail} onChange={e => setWantEmail(e.target.checked)} className="rounded text-indigo-600 focus:ring-indigo-500" />
                אני רוצה לקבל התראות למייל על תגובות חדשות בקמפיין זה.
              </label>

              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setCommentModalData(null)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium text-sm transition-colors"
                >
                  סגור
                </button>
                <button
                  onClick={() => {
                    if (!commentModalData.text.trim()) return;
                    const newComments = [...commentModalData.comments, {
                      text: commentModalData.text,
                      date: new Date().toISOString(),
                      author: currentUser?.displayName?.split(' ')[0] || 'אורח',
                      photoURL: currentUser?.photoURL || '',
                      email: currentUser?.email || ''
                    }];
                    onUpdateComment(commentModalData.id, newComments, true);
                    if (wantEmail) onSubscribeUser(commentModalData.id);
                    setCommentModalData(null);
                  }}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium text-sm transition-colors shadow-sm"
                >
                  הוסף תגובה
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- Calendar View Component ---
function CalendarView({ campaigns, onEdit, onDelete, onDuplicate, getStatusColor, filterMonth, setFilterMonth, onQuickStatusChange, onOpenComment }) {
  const [showOptionsPopup, setShowOptionsPopup] = useState(false);
  const [cardOptions, setCardOptions] = useState({
    showImage: true,
    showPlatform: true,
    showStatus: false,
    showType: false
  });

  const [currentDate, setCurrentDate] = useState(() => {
    const defaultDate = new Date();
    if (filterMonth !== 'All') {
      defaultDate.setMonth(parseInt(filterMonth, 10));
    }
    return defaultDate;
  });

  useEffect(() => {
    if (filterMonth !== 'All') {
      setCurrentDate(prev => {
        if (prev.getMonth().toString() !== filterMonth) {
          const newD = new Date(prev);
          newD.setMonth(parseInt(filterMonth, 10));
          return newD;
        }
        return prev;
      });
    }
  }, [filterMonth]);

  const getDaysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();

  const prevMonth = () => {
    setCurrentDate(prev => {
      const newD = new Date(prev.getFullYear(), prev.getMonth() - 1, 1);
      setFilterMonth(newD.getMonth().toString());
      return newD;
    });
  };

  const nextMonth = () => {
    setCurrentDate(prev => {
      const newD = new Date(prev.getFullYear(), prev.getMonth() + 1, 1);
      setFilterMonth(newD.getMonth().toString());
      return newD;
    });
  };

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month); // 0 = Sunday

  const monthNames = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
  const dayNames = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];

  // Create grid cells
  const days = [];
  for (let i = 0; i < firstDay; i++) {
    days.push(null); // Empty cells before 1st of month
  }
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(i);
  }

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden animate-in fade-in duration-300">
      {/* Calendar Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50 relative">
        <h2 className="text-xl font-bold text-slate-900">{monthNames[month]} {year}</h2>
        <div className="flex gap-2">
          <div className="relative">
            <button onClick={() => setShowOptionsPopup(!showOptionsPopup)} className="p-2 hover:bg-white rounded-lg border border-transparent hover:border-slate-200 transition-colors" title="אפשרויות תצוגה">
              <Settings className="w-5 h-5 text-slate-600 cursor-pointer" />
            </button>
            {showOptionsPopup && (
              <div className="absolute top-12 left-0 bg-white shadow-xl border border-slate-200 rounded-lg p-4 w-52 z-20 flex flex-col gap-3">
                <h3 className="text-sm font-bold border-b pb-2 mb-1 text-slate-800">הגדרות תצוגה לכרטיס</h3>
                <label className="flex items-center gap-2 text-sm cursor-pointer text-slate-700">
                  <input type="checkbox" checked={cardOptions.showImage} onChange={(e) => setCardOptions({ ...cardOptions, showImage: e.target.checked })} className="rounded text-rose-600 focus:ring-rose-500" />
                  הצג תמונות
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer text-slate-700">
                  <input type="checkbox" checked={cardOptions.showPlatform} onChange={(e) => setCardOptions({ ...cardOptions, showPlatform: e.target.checked })} className="rounded text-rose-600 focus:ring-rose-500" />
                  הצג פלטפורמות
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer text-slate-700">
                  <input type="checkbox" checked={cardOptions.showStatus} onChange={(e) => setCardOptions({ ...cardOptions, showStatus: e.target.checked })} className="rounded text-rose-600 focus:ring-rose-500" />
                  הצג תגית סטטוס
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer text-slate-700">
                  <input type="checkbox" checked={cardOptions.showType} onChange={(e) => setCardOptions({ ...cardOptions, showType: e.target.checked })} className="rounded text-rose-600 focus:ring-rose-500" />
                  הצג תגית סוג פנייה
                </label>
              </div>
            )}
          </div>
          <button onClick={prevMonth} className="p-2 hover:bg-white rounded-lg border border-transparent hover:border-slate-200 transition-colors">
            <ChevronRight className="w-5 h-5 text-slate-600" /> {/* Right arrow for PREV because RTL */}
          </button>
          <button onClick={nextMonth} className="p-2 hover:bg-white rounded-lg border border-transparent hover:border-slate-200 transition-colors">
            <ChevronLeft className="w-5 h-5 text-slate-600" /> {/* Left arrow for NEXT because RTL */}
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 border-b border-slate-200">
        {dayNames.map(day => (
          <div key={day} className="py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider bg-slate-50/50">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 auto-rows-[minmax(120px,auto)]">
        {days.map((day, index) => {
          if (!day) return <div key={`empty-${index}`} className="border-b border-l border-slate-100 bg-slate-50/30"></div>;

          // Find campaigns for this day
          // Robust date matching handling both strings and timezones
          const targetDateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

          const dayCampaigns = campaigns.filter(c => {
            if (!c.publishDate) return false;
            // Exact match (YYY-MM-DD from UI)
            if (c.publishDate.startsWith(targetDateStr)) return true;
            // Robust parsing (handles CSV dynamic strings like "March 1, 2026")
            const d = new Date(c.publishDate);
            if (!isNaN(d)) {
              return d.getFullYear() === year && d.getMonth() === month && d.getDate() === day;
            }
            return false;
          });

          const isToday = new Date().toDateString() === new Date(year, month, day).toDateString();

          return (
            <div key={day} className={`border-b border-l border-slate-100 p-2 transition-colors hover:bg-slate-50 ${isToday ? 'bg-blue-50/30' : ''}`}>
              <div className={`text-sm font-semibold mb-2 w-7 h-7 flex items-center justify-center rounded-full ${isToday ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-600'}`}>
                {day}
              </div>
              <div className="space-y-1.5 flex flex-col items-start w-full cursor-pointer">
                {dayCampaigns.map(camp => {
                  return (
                    <div
                      key={camp.id}
                      onClick={() => onEdit(camp.id)}
                      className={`text-xs rounded-md w-full border overflow-hidden transition-all hover:scale-[1.02] ${getStatusColor(camp.status)} shadow-sm flex flex-col relative group`}
                      title={camp.title}
                    >
                      {/* Action Quick Buttons */}
                      {(onDelete || onDuplicate) && (
                        <div className="absolute top-1 left-1 flex gap-1 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                          {onDuplicate && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onDuplicate(camp);
                              }}
                              className="p-1 bg-white/90 shadow text-slate-400 hover:text-indigo-600 rounded"
                              title="שכפל קמפיין"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                          )}
                          {onDelete && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (confirm('האם אתה בטוח שברצונך למחוק קמפיין זה לצמיתות?')) onDelete(camp.id);
                              }}
                              className="p-1 bg-white/90 shadow text-slate-400 hover:text-red-600 rounded"
                              title="מחק קמפיין"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      )}
                      {cardOptions.showImage && camp.image && (
                        <div className="w-full h-16 bg-slate-200 border-b border-inherit opacity-90 hover:opacity-100 transition-opacity">
                          <img src={camp.image} alt="" className="w-full h-full object-cover" />
                        </div>
                      )}
                      <div className="p-1.5 flex-1 min-w-0 flex flex-col items-start">
                        <span className="font-semibold block truncate leading-tight w-full">{camp.title}</span>
                        {cardOptions.showPlatform && (
                          <span className="text-[10px] opacity-80 block truncate leading-tight mt-0.5 w-full">{camp.platforms?.[0] || 'כללי'}</span>
                        )}

                        {/* Optional Tags */}
                        {(cardOptions.showStatus || cardOptions.showType) && (
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {cardOptions.showStatus && (
                              <span className={`px-1 py-0.5 text-[9px] font-bold rounded shadow-sm border ${getStatusColor(camp.status)}`}>{camp.status}</span>
                            )}
                            {cardOptions.showType && (
                              <span className="px-1 py-0.5 text-[9px] font-bold rounded shadow-sm bg-slate-100 text-slate-700 border border-slate-200">{camp.type || 'אורגני'}</span>
                            )}
                          </div>
                        )}

                        {/* Guest Action Buttons (Calendar) */}
                        <div className="flex w-full gap-1 mt-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (confirm('האם לאשר קמפיין זה?')) onQuickStatusChange(camp.id, 'מוכן לפרסום');
                            }}
                            className="flex-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-bold py-1 rounded transition-colors text-center border border-emerald-200"
                          >
                            אישור
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              const legacyObj = camp.clientComment ? [{ text: camp.clientComment, date: new Date().toISOString(), author: 'תגובה' }] : [];
                              const existingComments = camp.comments || legacyObj;
                              onOpenComment({ id: camp.id, title: camp.title, comments: existingComments, text: "" });
                            }}
                            className="flex-1 bg-white hover:bg-slate-50 text-slate-600 text-[10px] font-bold py-1 rounded transition-colors text-center border border-slate-200"
                          >
                            הערה/דחייה
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// --- Editor / Viewer Component ---
function CampaignEditor({ campaign, onSave, onCancel, onDelete, isAdmin }) {
  const [formData, setFormData] = useState(campaign || {
    title: "",
    image: "",
    publishDate: "",
    status: "מחכה לאישור",
    type: "אורגני",
    platforms: [],
    adType: "פוסט",
    script: "",
    notes: "",
    goal: "",
    clientComment: "",
    additionalImages: []
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handlePlatformToggle = (platform) => {
    if (!isAdmin) return;
    setFormData(prev => {
      const platforms = prev.platforms || [];
      if (platforms.includes(platform)) {
        return { ...prev, platforms: platforms.filter(p => p !== platform) };
      } else {
        return { ...prev, platforms: [...platforms, platform] };
      }
    });
  };

  const handleAlertDelete = () => {
    if (confirm('האם אתה בטוח שברצונך למחוק קמפיין זה לצמיתות?')) {
      onDelete();
    }
  };

  const imageInputRef = React.useRef(null);
  const additionalImagesInputRef = React.useRef(null);

  const compressImage = (file, maxWidth = 800, maxHeight = 800, quality = 0.7) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          let { width, height } = img;
          if (width > height && width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = event.target.result;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        alert("התמונה גדולה מדי לפני כיווץ (מעל 10MB). כדאי לבחור תמונה קטנה יותר.");
        return;
      }
      try {
        const compressedBase64 = await compressImage(file, 1000, 1000, 0.75);
        setFormData(prev => ({ ...prev, image: compressedBase64 }));
      } catch (err) {
        console.error("שגיאה בכיווץ תמונה:", err);
      }
    }
  };

  const handleMultipleImagesUpload = async (e) => {
    const files = Array.from(e.target.files);
    const validFiles = files.filter(f => {
      if (f.size > 10 * 1024 * 1024) {
        alert(`התמונה ${f.name} גדולה מדי (מעל 10MB) ולא תועלה.`);
        return false;
      }
      return true;
    });

    const base64Promises = validFiles.map(file => compressImage(file, 800, 800, 0.75));
    try {
      const base64Images = await Promise.all(base64Promises);
      setFormData(prev => ({
        ...prev,
        additionalImages: [...(prev.additionalImages || []), ...base64Images]
      }));
    } catch (err) {
      console.error("שגיאה בכיווץ תמונות נלוות:", err);
    }

    // Reset input
    if (additionalImagesInputRef.current) {
      additionalImagesInputRef.current.value = '';
    }
  };

  const removeAdditionalImage = (indexToRemove) => {
    setFormData(prev => ({
      ...prev,
      additionalImages: (prev.additionalImages || []).filter((_, index) => index !== indexToRemove)
    }));
  };

  return (
    <div className="w-full space-y-6 pb-8 animate-in fade-in duration-300 bg-slate-50/30">
      {/* Header Actions */}
      <div className="flex items-center justify-between bg-white p-4 border-b border-slate-200 sticky top-0 z-10 shadow-sm">
        <button
          onClick={onCancel}
          className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors font-medium text-sm"
        >
          <ArrowRight className="w-4 h-4" />
          סגור
        </button>
        <div className="flex gap-2">
          {isAdmin && onDelete && (
            <button
              onClick={handleAlertDelete}
              className="flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors font-medium text-sm"
            >
              <Trash2 className="w-4 h-4" />
              מחק
            </button>
          )}
          <button
            onClick={() => onSave(formData)}
            className="flex items-center gap-2 px-6 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg transition-colors font-medium text-sm shadow-sm"
          >
            <Save className="w-4 h-4" />
            {isAdmin ? "שמור שינויים בענן" : "שלח תגובה / הערה"}
          </button>
        </div>
      </div>

      <div className="bg-white overflow-hidden flex flex-col pt-2">

        {/* BIG VISUAL HEADER */}
        <div className="relative h-72 md:h-96 w-full bg-slate-100 group overflow-hidden">
          <div className="h-full w-full relative">
            {formData.image ? (
              <img src={formData.image} alt="נושא הקמפיין" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 space-y-3">
                <ImageIcon className="w-16 h-16 opacity-50" />
                <span className="text-sm font-medium">לא נבחרה תמונה (לחץ על סמל התמונה למעלה כדי להוסיף)</span>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>

            {/* Title Overlay */}
            <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8">
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                disabled={!isAdmin}
                placeholder="הכנס שם קמפיין..."
                className="w-full text-3xl md:text-5xl font-bold text-white bg-transparent border-none placeholder-white/50 focus:ring-0 p-0 outline-none disabled:opacity-90"
              />
            </div>
          </div>

          {/* Image URL Input overlay */}
          {isAdmin && (
            <div className="absolute top-4 right-4 bg-white/90 backdrop-blur p-2 rounded-lg shadow-lg flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity focus-within:opacity-100 w-96 max-w-[90%] border border-slate-200">
              <ImageIcon className="w-4 h-4 text-slate-500 shrink-0" />
              <input
                type="text"
                name="image"
                value={formData.image}
                onChange={handleChange}
                placeholder="הדבק קישור לתמונה (URL)"
                className="flex-1 bg-transparent border-none text-sm focus:ring-0 outline-none text-left"
                dir="ltr"
              />
              <div className="w-px h-4 bg-slate-300 mx-1"></div>
              <input type="file" accept="image/*" ref={imageInputRef} onChange={handleImageUpload} className="hidden" />
              <button
                onClick={() => imageInputRef.current?.click()}
                className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium py-1.5 px-3 rounded-md transition-colors whitespace-nowrap flex items-center gap-1 shrink-0"
              >
                <Upload className="w-3 h-3" />
                העלה מהמחשב
              </button>
            </div>
          )}
        </div>

        <div className="p-6 md:p-8 space-y-10">

          {/* Metadata Grid */}
          <div className="grid grid-cols-2 gap-4 p-5 bg-slate-50 border-b border-t border-slate-100 text-sm">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">תאריך פרסום</label>
              <input
                type="date"
                name="publishDate"
                value={formData.publishDate}
                onChange={handleChange}
                disabled={!isAdmin}
                className="w-full bg-transparent border-none p-0 focus:ring-0 font-medium text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">סטטוס</label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                disabled={!isAdmin}
                className="w-full bg-transparent border-none p-0 focus:ring-0 font-medium text-slate-900 cursor-pointer"
              >
                {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">סוג פנייה</label>
              <select
                name="type"
                value={formData.type}
                onChange={handleChange}
                disabled={!isAdmin}
                className="w-full bg-transparent border-none p-0 focus:ring-0 font-medium text-rose-600 cursor-pointer"
              >
                {TYPE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">סוג מודעה</label>
              <select
                name="adType"
                value={formData.adType}
                onChange={handleChange}
                disabled={!isAdmin}
                className="w-full bg-transparent border-none p-0 focus:ring-0 font-medium text-blue-600 cursor-pointer"
              >
                {AD_TYPE_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          {/* Script Section */}
          <div className="px-5 mt-4">
            <div className="flex items-center justify-between mb-4 border-b border-slate-200 pb-2">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-rose-600" />
                <h2 className="text-lg font-bold text-slate-900">תסריט / תוכן</h2>
              </div>
              {isAdmin && (
                <div>
                  <input type="file" multiple accept="image/*" ref={additionalImagesInputRef} onChange={handleMultipleImagesUpload} className="hidden" />
                  <button
                    onClick={() => additionalImagesInputRef.current?.click()}
                    className="flex justify-center items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg transition-colors border border-indigo-200"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    הוסף תמונות לעזר
                  </button>
                </div>
              )}
            </div>

            <textarea
              name="script"
              value={formData.script}
              onChange={handleChange}
              disabled={!isAdmin}
              placeholder="כתוב כאן את התסריט לקליפ...
הטקסט יופיע בגדול וברור."
              className="w-full min-h-[250px] p-4 bg-yellow-50/50 rounded-xl border border-yellow-200 text-base leading-relaxed focus:ring-2 focus:ring-rose-500 outline-none resize-y shadow-inner text-slate-800 disabled:bg-slate-50 disabled:opacity-75"
            />

            {/* Additional Images Viewer */}
            {(formData.additionalImages && formData.additionalImages.length > 0) && (
              <div className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <h3 className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-slate-400" />
                  תמונות נוספות / רפרנסים
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {formData.additionalImages.map((imgSrc, idx) => (
                    <div key={idx} className="relative group rounded-lg overflow-hidden border border-slate-200 bg-white aspect-square shadow-sm hover:shadow-md transition-shadow">
                      <img src={imgSrc} alt={`additional-${idx}`} className="w-full h-full object-cover" />
                      {/* View Fullscreen maybe? Or just remove button for admins */}
                      {isAdmin && (
                        <button
                          onClick={(e) => { e.stopPropagation(); removeAdditionalImage(idx); }}
                          className="absolute top-1 left-1 p-1 bg-white/90 shadow text-slate-400 hover:text-red-600 rounded opacity-0 group-hover:opacity-100 transition-opacity z-10"
                          title="מחק תמונה"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* תגובת לקוח בעורך המלא (הורד אל מתחת לתסריט) */}
          <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 mt-6 mx-5">
            <h3 className="text-sm font-bold text-indigo-900 mb-2 flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-indigo-600" />
              הערות
            </h3>
            <textarea
              name="clientComment"
              value={formData.clientComment || ""}
              onChange={handleChange}
              placeholder="כתבי כאן את ההערות שלך ונשמור אותן בקמפיין..."
              className="w-full min-h-[80px] p-3 bg-white border border-indigo-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none text-slate-700 placeholder-slate-400 disabled:opacity-75 disabled:bg-slate-50"
            />
          </div>

          <div className="flex flex-col gap-6 px-5 mt-6 pb-6">
            {/* Platforms */}
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                <LayoutGrid className="w-4 h-4 text-slate-500" />
                פלטפורמות הפצה
              </h3>
              <div className="flex flex-wrap gap-2">
                {PLATFORM_OPTIONS.map(platform => (
                  <button
                    key={platform}
                    onClick={() => handlePlatformToggle(platform)}
                    disabled={!isAdmin}
                    className={`px-4 py-2 rounded-lg text-sm font-medium border transition-all ${(formData.platforms || []).includes(platform)
                      ? 'bg-slate-900 border-slate-900 text-white shadow-sm'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                      } ${!isAdmin && 'opacity-60 cursor-default'}`}
                  >
                    {platform}
                  </button>
                ))}
              </div>
            </div>

            {/* Goal */}
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-slate-500" />
                מטרת הקמפיין
              </h3>
              <input
                type="text"
                name="goal"
                value={formData.goal}
                onChange={handleChange}
                disabled={!isAdmin}
                placeholder="לדוגמה: מכירת מארזי חג, חשיפה ליקב..."
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-rose-500 outline-none disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
              <Edit3 className="w-4 h-4 text-slate-500" />
              הערות והנחיות לצוות
            </h3>
            <textarea
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              disabled={!isAdmin}
              placeholder="הערות מיוחדות, הנחיות לצלם, לינקים לרפרנסים..."
              className="w-full min-h-[100px] p-4 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-rose-500 outline-none text-slate-700 disabled:bg-slate-100 disabled:opacity-75"
            />
          </div>

        </div>
      </div>
    </div>
  );
}
