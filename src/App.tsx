/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, FormEvent } from "react";
import {
  Bike,
  Calendar,
  ShieldCheck,
  BarChart3,
  MapPin,
  ArrowRight,
  TrendingUp,
  Leaf,
  DollarSign,
  AlertTriangle,
  Star,
  Clock,
  Send,
  Sparkles,
  Search,
  CheckCircle,
  HelpCircle,
  Users,
  Activity,
  Phone,
  Lock,
  Plus,
  Trash2,
  RefreshCw,
  MessageSquare,
  LogOut,
  User,
  UserPlus
} from "lucide-react";
import { Driver, Trip, Feedback, OperationalInsight, SafetyAssistantResponse } from "./types";
import logo from './assets/images/logo.jpg';

// Standard Kampala locations for route simulation
const KAMPALA_LOCATIONS = [
  { name: "Kampala Central Station", lat: 0.3136, lng: 32.5811 },
  { name: "Nakasero Market", lat: 0.3156, lng: 32.5911 },
  { name: "Makerere University Main Gate", lat: 0.3290, lng: 32.5710 },
  { name: "Acacia Mall, Kololo", lat: 0.3345, lng: 32.5972 },
  { name: "Mengo Palace", lat: 0.3060, lng: 32.5695 },
  { name: "Bukoto Flats", lat: 0.3292, lng: 32.5950 },
  { name: "Wandegeya Roundabout", lat: 0.3230, lng: 32.5750 },
  { name: "Kamwokya Market", lat: 0.3310, lng: 32.5890 }
];

export default function App() {
  // Navigation
  const [activeTab, setActiveTab] = useState<'commuter' | 'schedules' | 'safety' | 'operations'>('commuter');

  // User Authentication / State
  const [currentUser, setCurrentUser] = useState<{ name: string; email: string; phone?: string } | null>(() => {
    const savedLoggedOut = localStorage.getItem("greenboda_user_logged_out");
    if (savedLoggedOut === "true") {
      return null;
    }
    const savedUser = localStorage.getItem("greenboda_current_user");
    if (savedUser) {
      try {
        return JSON.parse(savedUser);
      } catch (e) {
        console.error("Failed to parse saved user", e);
      }
    }
    return null;
  });

  // Signup Form States
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPhone, setSignupPhone] = useState('+256 ');

  // Universal Data State
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [insights, setInsights] = useState<OperationalInsight | null>(null);
  const [loadingDrivers, setLoadingDrivers] = useState(false);
  const [loadingFeedbacks, setLoadingFeedbacks] = useState(false);
  const [loadingInsights, setLoadingInsights] = useState(false);

  // Commuter Tab States
  const [startPoint, setStartPoint] = useState(KAMPALA_LOCATIONS[0]);
  const [endPoint, setEndPoint] = useState(KAMPALA_LOCATIONS[2]);
  const [trafficLevel, setTrafficLevel] = useState<'low' | 'moderate' | 'heavy'>('moderate');
  const [calculationResult, setCalculationResult] = useState<{
    distanceKm: number;
    baseFare: number;
    surgeFactor: number;
    totalFare: number;
    ecoRoute: { lat: number; lng: number }[];
    standardRoute: { lat: number; lng: number }[];
    co2SavingPotential: number;
    trafficLevel: string;
  } | null>(null);
  
  const [selectedRouteType, setSelectedRouteType] = useState<'standard' | 'eco'>('eco');
  const [selectedFuelPreference, setSelectedFuelPreference] = useState<'any' | 'electric'>('electric');
  const [isCalculating, setIsCalculating] = useState(false);
  
  // Trip Booking States
  const [currentActiveTrip, setCurrentActiveTrip] = useState<Trip | null>(null);
  const [bookingStatus, setBookingStatus] = useState<'idle' | 'searching' | 'confirmed' | 'riding' | 'payment_required' | 'completed'>('idle');
  const [commuterPaymentMethod, setCommuterPaymentMethod] = useState<'mobile_money' | 'card' | 'cash'>('mobile_money');
  const [paymentPhone, setPaymentPhone] = useState('+256 ');
  const [paymentOTP, setPaymentOTP] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  
  // Post Trip Rating States
  const [tripRating, setTripRating] = useState<number>(5);
  const [tripComment, setTripComment] = useState('');
  const [tripReviewSubmitted, setTripReviewSubmitted] = useState(false);

  // Driver Schedules Management States
  const [selectedDriverId, setSelectedDriverId] = useState<string>('');
  const [newShiftText, setNewShiftText] = useState('');

  // Safety Assistant States
  const [safetyPhrase, setSafetyPhrase] = useState('');
  const [safetyAssistantOutput, setSafetyAssistantOutput] = useState<SafetyAssistantResponse | null>(null);
  const [isEvaluatingSafety, setIsEvaluatingSafety] = useState(false);
  const [customPhraseTriggered, setCustomPhraseTriggered] = useState(false);

  // Community Feedback Form States
  const [feedbackEmail, setFeedbackEmail] = useState('');
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackCategory, setFeedbackCategory] = useState<'safety' | 'driver' | 'pricing' | 'route' | 'general'>('general');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [feedbackSuccessMessage, setFeedbackSuccessMessage] = useState('');

  // Simulated Tracker Map animation state
  const [rideProgress, setRideProgress] = useState(0); // 0 to 100 %
  const mapCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Initial Data Fetch
  useEffect(() => {
    fetchDrivers();
    fetchFeedbacks();
    fetchInsights();
  }, []);

  // Keep form fields synced with logged in user
  useEffect(() => {
    if (currentUser) {
      setFeedbackEmail(currentUser.email);
      if (currentUser.phone) {
        setPaymentPhone(currentUser.phone);
      }
    }
  }, [currentUser]);

  // Fetch Drivers
  const fetchDrivers = async () => {
    setLoadingDrivers(true);
    try {
      const res = await fetch('/api/drivers');
      const data = await res.json();
      setDrivers(data);
      if (data.length > 0 && !selectedDriverId) {
        setSelectedDriverId(data[0].id);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingDrivers(false);
    }
  };

  // Fetch Feedbacks
  const fetchFeedbacks = async () => {
    setLoadingFeedbacks(true);
    try {
      const res = await fetch('/api/feedback');
      const data = await res.json();
      setFeedbacks(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingFeedbacks(false);
    }
  };

  // Fetch Insights
  const fetchInsights = async () => {
    setLoadingInsights(true);
    try {
      const res = await fetch('/api/insights');
      const data = await res.json();
      setInsights(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingInsights(false);
    }
  };

  // Automated Dynamic Fare Calculator Trigger
  const handleCalculateFare = async () => {
    setIsCalculating(true);
    try {
      const res = await fetch('/api/trips/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          startCoords: { lat: startPoint.lat, lng: startPoint.lng },
          endCoords: { lat: endPoint.lat, lng: endPoint.lng },
          trafficLevel
        })
      });
      const data = await res.json();
      setCalculationResult(data);
    } catch (e) {
      console.error("Fare calculation error:", e);
    } finally {
      setIsCalculating(false);
    }
  };

  // Trigger initial calculation on location change
  useEffect(() => {
    handleCalculateFare();
  }, [startPoint, endPoint, trafficLevel]);

  // Book a Boda Boda
  const handleBookBoda = async () => {
    if (!calculationResult) return;
    setBookingStatus('searching');
    
    // Choose an active driver that matches preferences
    const potentialDrivers = drivers.filter(d => {
      if (d.status !== 'active') return false;
      if (selectedFuelPreference === 'electric') {
        return d.fuelType === 'electric' || d.fuelType === 'hybrid';
      }
      return true;
    });

    const driverToAssign = potentialDrivers.length > 0 ? potentialDrivers[0] : drivers.find(d => d.status === 'active');

    try {
      const res = await fetch('/api/trips/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          commuterId: currentUser?.name || 'commuter_01',
          startName: startPoint.name,
          endName: endPoint.name,
          startCoords: { lat: startPoint.lat, lng: startPoint.lng },
          endCoords: { lat: endPoint.lat, lng: endPoint.lng },
          distanceKm: calculationResult.distanceKm,
          totalFare: calculationResult.totalFare,
          paymentMethod: commuterPaymentMethod,
          driverId: driverToAssign?.id
        })
      });
      const data = await res.json();
      
      if (data.error) {
        alert(data.error);
        setBookingStatus('idle');
        return;
      }

      setCurrentActiveTrip(data.trip);
      setBookingStatus('confirmed');
      setRideProgress(0);

      // Refresh drivers immediately
      fetchDrivers();

      // Trigger automatic simulated trip movement
      setTimeout(() => {
        setBookingStatus('riding');
      }, 3000);

    } catch (e) {
      console.error(e);
      setBookingStatus('idle');
    }
  };

  // Simulate rider movement
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (bookingStatus === 'riding') {
      interval = setInterval(() => {
        setRideProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setBookingStatus('payment_required');
            return 100;
          }
          // Increments based on selected route type (Eco route experiences less delays!)
          const step = selectedRouteType === 'eco' ? 8 : 4;
          return prev + step;
        });
      }, 800);
    }
    return () => clearInterval(interval);
  }, [bookingStatus, selectedRouteType]);

  // Handle Payment Initiation
  const triggerOtpRequest = () => {
    if (!paymentPhone || paymentPhone.length < 9) {
      setPaymentError("Please provide a valid MTN MoMo or Airtel Money number.");
      return;
    }
    setPaymentError('');
    setOtpSent(true);
  };

  // Submit Secure Payment verification
  const handlePaymentSubmit = async () => {
    if (!currentActiveTrip) return;
    setPaymentProcessing(true);
    setPaymentError('');

    try {
      const res = await fetch('/api/trips/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tripId: currentActiveTrip.id,
          otpCode: paymentOTP,
          phoneNumber: paymentPhone
        })
      });
      const data = await res.json();
      if (data.error) {
        setPaymentError(data.error);
      } else {
        setBookingStatus('completed');
        setTripReviewSubmitted(false);
      }
    } catch (e) {
      setPaymentError("Payment service unreachable. Please retry.");
    } finally {
      setPaymentProcessing(false);
    }
  };

  // Submit Final Trip Rating & Review
  const handleCompleteTripAndRate = async () => {
    if (!currentActiveTrip) return;
    try {
      await fetch('/api/trips/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tripId: currentActiveTrip.id,
          rating: tripRating,
          feedbackComment: tripComment
        })
      });

      // Submit feedback automatically too
      if (tripComment.trim() !== '') {
        await fetch('/api/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userEmail: currentUser?.email || 'commuter_rider@greenboda.ug',
            rating: tripRating,
            comment: `Ride with ${currentActiveTrip.driverName || 'GreenBoda'}: ${tripComment}`,
            category: 'driver'
          })
        });
      }

      setTripReviewSubmitted(true);
      
      // Delay reset back to main booking interface
      setTimeout(() => {
        setBookingStatus('idle');
        setCurrentActiveTrip(null);
        setCalculationResult(null);
        setTripComment('');
        setOtpSent(false);
        setPaymentOTP('');
        // Refresh systems
        fetchDrivers();
        fetchFeedbacks();
        fetchInsights();
        handleCalculateFare();
      }, 2000);

    } catch (e) {
      console.error(e);
    }
  };

  // Cancel Pending Ride Bookings
  const handleCancelBooking = () => {
    setBookingStatus('idle');
    setCurrentActiveTrip(null);
    fetchDrivers();
  };

  // Driver weekly shift schedule modifications
  const handleAddShift = async () => {
    if (!newShiftText.trim() || !selectedDriverId) return;
    const driver = drivers.find(d => d.id === selectedDriverId);
    if (!driver) return;

    const updatedSchedule = [...driver.schedule, newShiftText.trim()];
    try {
      const res = await fetch('/api/drivers/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          driverId: selectedDriverId,
          schedule: updatedSchedule
        })
      });
      const data = await res.json();
      if (data.success) {
        setDrivers(prev => prev.map(d => d.id === selectedDriverId ? { ...d, schedule: updatedSchedule } : d));
        setNewShiftText('');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRemoveShift = async (indexToRemove: number) => {
    if (!selectedDriverId) return;
    const driver = drivers.find(d => d.id === selectedDriverId);
    if (!driver) return;

    const updatedSchedule = driver.schedule.filter((_, i) => i !== indexToRemove);
    try {
      const res = await fetch('/api/drivers/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          driverId: selectedDriverId,
          schedule: updatedSchedule
        })
      });
      if (res.ok) {
        setDrivers(prev => prev.map(d => d.id === selectedDriverId ? { ...d, schedule: updatedSchedule } : d));
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Safety Assistant Phrase Dispatcher
  const handleCheckSafetyPhrase = async (presetText?: string) => {
    const textToEvaluate = presetText || safetyPhrase;
    if (!textToEvaluate.trim()) return;

    setIsEvaluatingSafety(true);
    setCustomPhraseTriggered(true);
    try {
      const res = await fetch('/api/safety/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phrase: textToEvaluate
        })
      });
      const data = await res.json();
      setSafetyAssistantOutput(data);
    } catch (e) {
      console.error(e);
    } finally {
      setIsEvaluatingSafety(false);
    }
  };

  // User submits general community feedback
  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackComment.trim()) return;

    setIsSubmittingFeedback(true);
    setFeedbackSuccessMessage('');
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userEmail: feedbackEmail,
          rating: feedbackRating,
          comment: feedbackComment,
          category: feedbackCategory
        })
      });
      const data = await res.json();
      if (data.success) {
        setFeedbackSuccessMessage("Shukrani/Thank you! Your feedback is processed by our SDG 11 operations analyzer.");
        setFeedbackComment('');
        setFeedbackRating(5);
        fetchFeedbacks();
        fetchInsights();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  // Canvas Vector Map Drawing logic
  useEffect(() => {
    const canvas = mapCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Grid coordinates mapping parameters
    const minLat = 0.3000;
    const maxLat = 0.3400;
    const minLng = 32.5600;
    const maxLng = 32.6100;

    const toCanvasCoords = (lat: number, lng: number) => {
      const x = ((lng - minLng) / (maxLng - minLng)) * canvas.width;
      // Latitude increases upwards, canvas Y goes downwards
      const y = canvas.height - (((lat - minLat) / (maxLat - minLat)) * canvas.height);
      return { x, y };
    };

    // 1. Draw Simulated Road Infrastructure (Grid of beautiful Kampala arterial roads)
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#e2e8f0"; // light gray streets
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Kampala Rd
    const rd1_start = toCanvasCoords(0.3120, 32.5650);
    const rd1_end = toCanvasCoords(0.3160, 32.6050);
    ctx.beginPath();
    ctx.moveTo(rd1_start.x, rd1_start.y);
    ctx.lineTo(rd1_end.x, rd1_end.y);
    ctx.stroke();

    // Bomber Rd / Makerere Hill Rd
    const rd2_start = toCanvasCoords(0.3100, 32.5720);
    const rd2_end = toCanvasCoords(0.3350, 32.5720);
    ctx.beginPath();
    ctx.moveTo(rd2_start.x, rd2_start.y);
    ctx.lineTo(rd2_end.x, rd2_end.y);
    ctx.stroke();

    // Kira Road / Acacia Ave
    const rd3_start = toCanvasCoords(0.3340, 32.5700);
    const rd3_end = toCanvasCoords(0.3340, 32.6000);
    ctx.beginPath();
    ctx.moveTo(rd3_start.x, rd3_start.y);
    ctx.lineTo(rd3_end.x, rd3_end.y);
    ctx.stroke();

    // 2. Draw traffic jam hotspot warning zones
    insights?.hotspots.forEach(spot => {
      let spotCoords = { lat: 0.3136, lng: 32.5811 }; // default Kampala central
      if (spot.toLowerCase().includes("road")) spotCoords = { lat: 0.3140, lng: 32.5850 };
      if (spot.toLowerCase().includes("wandegeya")) spotCoords = { lat: 0.3230, lng: 32.5750 };
      if (spot.toLowerCase().includes("clock")) spotCoords = { lat: 0.3060, lng: 32.5780 };
      
      const { x, y } = toCanvasCoords(spotCoords.lat, spotCoords.lng);
      
      // Draw alert glow
      ctx.beginPath();
      ctx.arc(x, y, 18, 0, 2 * Math.PI);
      ctx.fillStyle = "rgba(239, 68, 68, 0.18)";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x, y, 6, 0, 2 * Math.PI);
      ctx.fillStyle = "#ef4444";
      ctx.fill();
    });

    // 3. Plot standard locations as subtle nodes
    KAMPALA_LOCATIONS.forEach(loc => {
      const { x, y } = toCanvasCoords(loc.lat, loc.lng);
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, 2 * Math.PI);
      ctx.fillStyle = "#94a3b8"; // Slate blue pins
      ctx.fill();
    });

    // 4. Draw calculated Active Commute Trip routes
    if (calculationResult) {
      const route = selectedRouteType === 'eco' ? calculationResult.ecoRoute : calculationResult.standardRoute;
      
      ctx.lineWidth = 5;
      ctx.strokeStyle = selectedRouteType === 'eco' ? "#10b981" : "#3b82f6"; // Green vs Blue route
      ctx.beginPath();

      route.forEach((node, idx) => {
        const { x, y } = toCanvasCoords(node.lat, node.lng);
        if (idx === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      });
      ctx.stroke();

      // Start Pin
      const startC = toCanvasCoords(startPoint.lat, startPoint.lng);
      ctx.beginPath();
      ctx.arc(startC.x, startC.y, 8, 0, 2 * Math.PI);
      ctx.fillStyle = "#10b981"; // Green starting dot
      ctx.fill();

      // End Pin
      const endC = toCanvasCoords(endPoint.lat, endPoint.lng);
      ctx.beginPath();
      ctx.arc(endC.x, endC.y, 8, 0, 2 * Math.PI);
      ctx.fillStyle = "#f59e0b"; // Orange end dot
      ctx.fill();

      // If active booking in progress, draw the animated motorcycle Boda marker
      if ((bookingStatus === 'riding' || bookingStatus === 'payment_required') && route.length >= 2) {
        // Interpolate current position along the segment array
        const totalSegments = route.length - 1;
        const segmentProgress = rideProgress / 100 * totalSegments;
        const currentSegmentIdx = Math.min(Math.floor(segmentProgress), totalSegments - 1);
        const ratio = segmentProgress - currentSegmentIdx;

        const pA = route[currentSegmentIdx];
        const pB = route[currentSegmentIdx + 1];

        const interpLat = pA.lat + (pB.lat - pA.lat) * ratio;
        const interpLng = pA.lng + (pB.lng - pA.lng) * ratio;

        const currentBodaCoords = toCanvasCoords(interpLat, interpLng);

        // Animated pulse wave around boda
        ctx.beginPath();
        ctx.arc(currentBodaCoords.x, currentBodaCoords.y, 14, 0, 2 * Math.PI);
        ctx.fillStyle = "rgba(16, 185, 129, 0.35)";
        ctx.fill();

        // Core boda node
        ctx.beginPath();
        ctx.arc(currentBodaCoords.x, currentBodaCoords.y, 7, 0, 2 * Math.PI);
        ctx.fillStyle = "#059669"; // Deep emerald boda dot
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.fill();
        ctx.stroke();

        // Draw text labeling
        ctx.fillStyle = "#064e3b";
        ctx.font = "bold 9px Inter";
        ctx.fillText("LIVE BODA", currentBodaCoords.x + 10, currentBodaCoords.y - 2);
      }
    }
  }, [calculationResult, selectedRouteType, rideProgress, bookingStatus, insights]);

  // Quick preset options for safety phrases
  const safetyPresets = [
    { label: "Luganda: Go Slow", phrase: "Sebo, avuga bubi, nnyamba avuga mpolampola!" },
    { label: "Swahili: Slow Down", phrase: "Tafadhali punguza mwendo, ninaogopa mwendokasi." },
    { label: "Sheng: Stop here", phrase: "Niaje dere, nishukishe hapa mbele kwa duka." },
    { label: "English: Unsafe", phrase: "I feel unsafe. The traffic is too aggressive here." }
  ];

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-emerald-950 text-slate-100 font-sans flex items-center justify-center p-4 sm:p-6 antialiased relative overflow-hidden">
        {/* Abstract background vector circles */}
        <div className="absolute top-0 left-0 w-96 h-96 bg-emerald-800/20 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl translate-x-1/2 translate-y-1/2 pointer-events-none"></div>

        <div className="w-full max-w-md bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-100 overflow-hidden relative z-10 flex flex-col animate-fade-in" id="signup-container">
          {/* Brand header */}
          <div className="bg-white border-b border-slate-100 p-6 text-slate-900 text-center flex flex-col items-center gap-2">
            <img 
              src={logo} 
              alt="GreenBoda Logo" 
              className="w-full max-w-[240px] h-auto object-contain rounded-xl shadow-sm mb-2"
              referrerPolicy="no-referrer"
            />
            <h1 className="text-xl font-display font-bold tracking-tight text-slate-800">Welcome to GreenBoda</h1>
            <p className="text-xs text-slate-500">SDG 11-aligned eco-optimized transit rosters & commute planning</p>
          </div>

          {/* Form container */}
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              if (!signupName.trim() || !signupEmail.trim()) return;
              const newUser = {
                name: signupName.trim(),
                email: signupEmail.trim(),
                phone: signupPhone.trim()
              };
              localStorage.setItem("greenboda_current_user", JSON.stringify(newUser));
              localStorage.removeItem("greenboda_user_logged_out");
              setCurrentUser(newUser);
            }} 
            className="p-6 sm:p-8 flex flex-col gap-4"
          >
            <div className="flex flex-col gap-1">
              <h2 className="text-lg font-bold text-slate-800">Create Rider Account</h2>
              <p className="text-xs text-slate-500">Sign up with your credentials to start planning carbon-neutral transit routes in Kampala.</p>
            </div>

            {/* Full Name Input */}
            <div className="flex flex-col gap-1.5 mt-2">
              <label className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-emerald-600" />
                Full Name
              </label>
              <input
                type="text"
                required
                value={signupName}
                onChange={(e) => setSignupName(e.target.value)}
                placeholder="e.g., Jjuuko Adinan"
                id="signup-name-input"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
              />
            </div>

            {/* Email Address Input */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                <Send className="w-3.5 h-3.5 text-emerald-600" />
                Email Address
              </label>
              <input
                type="email"
                required
                value={signupEmail}
                onChange={(e) => setSignupEmail(e.target.value)}
                placeholder="your.email@gmail.com"
                id="signup-email-input"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
              />
            </div>

            {/* Phone Number Input */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-emerald-600" />
                Phone Number
              </label>
              <input
                type="tel"
                required
                value={signupPhone}
                onChange={(e) => setSignupPhone(e.target.value)}
                placeholder="+256 701 000 000"
                id="signup-phone-input"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
              />
            </div>

            {/* Register Action Button */}
            <button
              type="submit"
              id="signup-submit-btn"
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl shadow-md hover:shadow-lg transition-all text-sm flex items-center justify-center gap-2 mt-2"
            >
              <UserPlus className="w-4 h-4" />
              Register & Start Commuting
            </button>

            {/* Quick Demo Restore Option */}
            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-slate-200"></div>
              <span className="flex-shrink mx-4 text-slate-400 text-[10px] font-mono uppercase tracking-wider">Or Quick Access</span>
              <div className="flex-grow border-t border-slate-200"></div>
            </div>

            <button
              type="button"
              onClick={() => {
                const defaultUser = {
                  name: "Adinan Jjuuko",
                  email: "jjuukoadinan4@gmail.com",
                  phone: "+256 701 987 654"
                };
                localStorage.setItem("greenboda_current_user", JSON.stringify(defaultUser));
                localStorage.removeItem("greenboda_user_logged_out");
                setCurrentUser(defaultUser);
              }}
              id="signup-default-btn"
              className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2.5 rounded-xl transition-all text-xs flex items-center justify-center gap-2 border border-slate-200"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              Sign In as Default Rider (Adinan Jjuuko)
            </button>
          </form>

          {/* SDG info footer */}
          <div className="bg-slate-50 px-6 py-4 border-t border-slate-100 flex items-center gap-2 text-[10px] text-slate-500">
            <Leaf className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>GreenBoda works for secure, accessible transport and improved road safety under SDG Target 11.2.</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col antialiased">
      {/* Header Banner */}
      <header className="bg-emerald-900 text-white shadow-lg sticky top-0 z-40 border-b border-emerald-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-white p-1 rounded-xl shadow-inner flex items-center justify-center overflow-hidden h-12 w-24">
              <img 
                src={logo} 
                alt="GreenBoda Logo" 
                className="w-full h-full object-cover"
                id="header-logo"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-display font-bold tracking-tight">GreenBoda</h1>
                <span className="bg-emerald-800 text-emerald-300 text-[10px] font-mono px-2 py-0.5 rounded-full border border-emerald-700">SDG 11 Sustainable Cities</span>
              </div>
              <p className="text-xs text-emerald-200 font-sans">Eco-Optimized Boda Transit, Driver Rosters, & Safety Hub</p>
            </div>
          </div>

          {/* Quick Stats & Profile Banner */}
          <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto justify-end">
            <div className="flex items-center gap-6 text-sm text-emerald-100 bg-emerald-950/40 px-4 py-2 rounded-xl border border-emerald-800/60 font-sans w-full sm:w-auto justify-around sm:justify-start">
              <div className="flex items-center gap-2">
                <Leaf className="w-4 h-4 text-emerald-400" />
                <span>CO₂ Saved: <strong className="text-emerald-300">86.6 kg</strong></span>
              </div>
              <div className="w-px h-4 bg-emerald-800"></div>
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-400" />
                <span>Active Fleet: <strong className="text-emerald-300">{drivers.filter(d => d.status === 'active').length} EV Bodas</strong></span>
              </div>
            </div>

            {currentUser && (
              <div className="flex items-center gap-3 bg-emerald-950/60 pl-3 pr-2 py-1.5 rounded-xl border border-emerald-800/60 w-full sm:w-auto justify-between sm:justify-start">
                <div className="flex flex-col text-left">
                  <span className="text-xs font-semibold text-emerald-100">{currentUser.name}</span>
                  <span className="text-[10px] text-emerald-300/80 font-mono tracking-tight">{currentUser.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center font-bold text-emerald-300 border border-emerald-500/30 font-display shrink-0">
                    {currentUser.name.charAt(0).toUpperCase()}
                  </div>
                  <button
                    onClick={() => {
                      localStorage.setItem("greenboda_user_logged_out", "true");
                      localStorage.removeItem("greenboda_current_user");
                      setCurrentUser(null);
                    }}
                    className="p-1.5 hover:bg-emerald-800 text-emerald-300 hover:text-white rounded-lg transition-colors shrink-0 flex items-center justify-center"
                    title="Log Out"
                    id="logout-button"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Primary Tab Navigation */}
      <div className="bg-white border-b border-slate-200 sticky top-[73px] sm:top-[76px] z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-1 sm:space-x-8 py-3 overflow-x-auto" aria-label="Tabs">
            <button
              onClick={() => { setActiveTab('commuter'); handleCalculateFare(); }}
              id="nav-commuter-tab"
              className={`flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'commuter'
                  ? 'bg-emerald-100 text-emerald-900 border-b-2 border-emerald-600'
                  : 'text-slate-600 hover:text-emerald-800 hover:bg-slate-50'
              }`}
            >
              <MapPin className="w-4 h-4" />
              Rider & Transit Tracker
            </button>

            <button
              onClick={() => setActiveTab('schedules')}
              id="nav-schedules-tab"
              className={`flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'schedules'
                  ? 'bg-emerald-100 text-emerald-900 border-b-2 border-emerald-600'
                  : 'text-slate-600 hover:text-emerald-800 hover:bg-slate-50'
              }`}
            >
              <Calendar className="w-4 h-4" />
              Driver Rosters & Shifts
            </button>

            <button
              onClick={() => setActiveTab('safety')}
              id="nav-safety-tab"
              className={`flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'safety'
                  ? 'bg-emerald-100 text-emerald-900 border-b-2 border-emerald-600'
                  : 'text-slate-600 hover:text-emerald-800 hover:bg-slate-50'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              Local Language Safety Assistant
            </button>

            <button
              onClick={() => setActiveTab('operations')}
              id="nav-operations-tab"
              className={`flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'operations'
                  ? 'bg-emerald-100 text-emerald-900 border-b-2 border-emerald-600'
                  : 'text-slate-600 hover:text-emerald-800 hover:bg-slate-50'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Operational Insights & Feedback
            </button>
          </nav>
        </div>
      </div>

      {/* Main Content Workspace */}
      <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full">
        
        {/* TAB 1: COMMUTER COMMUTE & TRACKING */}
        {activeTab === 'commuter' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in">
            {/* Control Sidebar (Columns 1-5) */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              
              {/* Fare Estimator & Location Selector */}
              {bookingStatus === 'idle' && (
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-display font-bold text-slate-800 flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-emerald-600" />
                      Plan Eco-Commute
                    </h2>
                    <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded-md font-mono">Kampala Streets</span>
                  </div>

                  {/* Starting Point Selection */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      Commence Ride (Start)
                    </label>
                    <div className="relative">
                      <select
                        value={startPoint.name}
                        onChange={(e) => {
                          const loc = KAMPALA_LOCATIONS.find(l => l.name === e.target.value);
                          if (loc) setStartPoint(loc);
                        }}
                        id="start-location-select"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                      >
                        {KAMPALA_LOCATIONS.map((loc) => (
                          <option key={loc.name} value={loc.name}>{loc.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Destination Selection */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                      Drop-off Destination (End)
                    </label>
                    <div className="relative">
                      <select
                        value={endPoint.name}
                        onChange={(e) => {
                          const loc = KAMPALA_LOCATIONS.find(l => l.name === e.target.value);
                          if (loc) setEndPoint(loc);
                        }}
                        id="end-location-select"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                      >
                        {KAMPALA_LOCATIONS.map((loc) => (
                          <option key={loc.name} value={loc.name}>{loc.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Traffic Level Simulator */}
                  <div className="grid grid-cols-3 gap-2">
                    {(['low', 'moderate', 'heavy'] as const).map((level) => (
                      <button
                        key={level}
                        onClick={() => setTrafficLevel(level)}
                        className={`text-xs py-2 rounded-lg font-semibold capitalize border transition-all ${
                          trafficLevel === level
                            ? 'bg-slate-900 border-slate-900 text-white shadow-sm'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {level} Traffic
                      </button>
                    ))}
                  </div>

                  {/* Eco-Rider Preference Filter */}
                  <div className="border-t border-slate-100 pt-4 flex flex-col gap-3">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Fleet Transition Choice</span>
                      <span className="text-xs text-emerald-600 bg-emerald-50 font-semibold px-2 py-0.5 rounded-full">Save Carbon</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setSelectedFuelPreference('any')}
                        className={`px-3 py-2 text-xs rounded-xl border font-medium flex items-center justify-center gap-1.5 transition-all ${
                          selectedFuelPreference === 'any'
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                            : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                        }`}
                      >
                        <Bike className="w-3.5 h-3.5" />
                        Any Boda
                      </button>
                      <button
                        onClick={() => setSelectedFuelPreference('electric')}
                        className={`px-3 py-2 text-xs rounded-xl border font-medium flex items-center justify-center gap-1.5 transition-all ${
                          selectedFuelPreference === 'electric'
                            ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                            : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                        }`}
                      >
                        <Leaf className="w-3.5 h-3.5" />
                        Electric EV Only
                      </button>
                    </div>
                  </div>

                  {/* Fare & Surge Display */}
                  {calculationResult && (
                    <div className="bg-emerald-50/50 p-4 rounded-xl border border-emerald-100 flex flex-col gap-3">
                      <div className="flex justify-between items-baseline">
                        <span className="text-xs text-emerald-800 font-medium">Estimated Eco-Fare</span>
                        <span className="text-xl font-bold text-emerald-950 font-mono">
                          {calculationResult.totalFare.toLocaleString()} UGX
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-500 font-medium pt-2 border-t border-emerald-100">
                        <div className="flex justify-between">
                          <span>Distance:</span>
                          <strong className="text-slate-800">{calculationResult.distanceKm} km</strong>
                        </div>
                        <div className="flex justify-between pl-2 border-l border-emerald-100">
                          <span>Surge Multiplier:</span>
                          <strong className={`${calculationResult.surgeFactor > 1.1 ? 'text-amber-600' : 'text-slate-800'}`}>
                            x{calculationResult.surgeFactor}
                          </strong>
                        </div>
                      </div>

                      {calculationResult.surgeFactor > 1.1 && (
                        <div className="bg-amber-50 text-amber-800 text-[10px] p-2 rounded-md flex items-center gap-1.5 border border-amber-200">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>Surge applied due to {trafficLevel} traffic & active afternoon peak demand.</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Book Button */}
                  <button
                    onClick={handleBookBoda}
                    id="book-ride-button"
                    className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700 transition-all flex items-center justify-center gap-2 shadow-md hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0"
                  >
                    Confirm Boda Ride Booking
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Booking Progress States */}
              {bookingStatus !== 'idle' && (
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-5">
                  
                  {/* Status Headers */}
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Ride Tracking Desk</span>
                    <span className="bg-emerald-100 text-emerald-800 font-mono text-xs font-semibold px-2 py-0.5 rounded-full">
                      ID: {currentActiveTrip?.id || "trip_pending"}
                    </span>
                  </div>

                  {/* 1. Searching Screen */}
                  {bookingStatus === 'searching' && (
                    <div className="py-8 flex flex-col items-center justify-center text-center gap-3">
                      <div className="relative">
                        <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 animate-bounce">
                          <Bike className="w-8 h-8" />
                        </div>
                        <div className="absolute inset-0 rounded-full border-2 border-emerald-500 animate-ping opacity-40"></div>
                      </div>
                      <div>
                        <h3 className="font-display font-bold text-slate-800">Dispatching Nearest GreenBoda</h3>
                        <p className="text-xs text-slate-500 max-w-xs mt-1">Filtering electric motorbikes on ecological route priority corridors.</p>
                      </div>
                    </div>
                  )}

                  {/* 2. Confirmed & Arriving Screen */}
                  {bookingStatus === 'confirmed' && (
                    <div className="flex flex-col gap-4">
                      <div className="flex items-start gap-3">
                        <div className="bg-amber-100 text-amber-800 p-2 rounded-xl">
                          <Clock className="w-5 h-5 animate-spin" />
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-800 text-sm">Boda is Arriving (ETA 2 mins)</h4>
                          <p className="text-xs text-slate-500">Your driver is making their way to {startPoint.name}.</p>
                        </div>
                      </div>

                      {/* Assigned Driver Details */}
                      {currentActiveTrip && (
                        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <img
                              src="https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100&h=100&fit=crop"
                              alt="Driver"
                              className="w-10 h-10 rounded-full object-cover border border-slate-300"
                            />
                            <div>
                              <h5 className="font-bold text-sm text-slate-800">{currentActiveTrip.driverName}</h5>
                              <div className="flex items-center gap-2">
                                <span className="bg-emerald-600 text-white text-[10px] px-1.5 py-0.5 rounded font-bold">
                                  {currentActiveTrip.driverPlate}
                                </span>
                                <span className="text-xs text-slate-500 flex items-center gap-0.5">
                                  <Star className="w-3 h-3 fill-amber-400 stroke-amber-400" />
                                  4.8
                                </span>
                              </div>
                            </div>
                          </div>
                          <a
                            href={`tel:${currentActiveTrip.driverPhone}`}
                            className="bg-white border border-slate-200 hover:bg-slate-100 p-2 rounded-full text-slate-600"
                          >
                            <Phone className="w-4 h-4" />
                          </a>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 3. In Progress Active Ride */}
                  {bookingStatus === 'riding' && (
                    <div className="flex flex-col gap-4">
                      <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-xl flex items-center gap-3">
                        <div className="bg-emerald-600 text-white p-2 rounded-lg shrink-0">
                          <Bike className="w-4 h-4 animate-pulse-slow" />
                        </div>
                        <div className="flex-grow">
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-bold text-emerald-800">Trip is In Progress</span>
                            <span className="text-[10px] font-mono font-bold text-emerald-600 bg-emerald-100 px-1.5 py-0.5 rounded-full">
                              {rideProgress}% Complete
                            </span>
                          </div>
                          {/* Ride progress bar */}
                          <div className="w-full bg-emerald-100 h-2 rounded-full mt-1.5 overflow-hidden">
                            <div
                              className="bg-emerald-600 h-2 rounded-full transition-all duration-300"
                              style={{ width: `${rideProgress}%` }}
                            ></div>
                          </div>
                        </div>
                      </div>

                      {/* Carbon emission offset visual */}
                      <div className="bg-emerald-950 text-emerald-100 p-3.5 rounded-xl flex items-center justify-between border border-emerald-900 shadow-inner">
                        <div className="flex items-center gap-2.5">
                          <Leaf className="w-5 h-5 text-emerald-400 fill-emerald-400/20" />
                          <div>
                            <p className="text-[10px] font-semibold text-emerald-300 uppercase tracking-wider">Sustainable Cities SDG 11 Metric</p>
                            <p className="text-xs text-white">This EV boda saves Kampala toxic fuel fumes</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-lg font-mono font-extrabold text-emerald-300">
                            +{(calculationResult?.co2SavingPotential || 0.42).toFixed(2)} kg
                          </span>
                          <p className="text-[9px] text-emerald-400">CO₂ Avoided</p>
                        </div>
                      </div>

                      {/* Live speed limit dashboard & active Local language speed caution reminder */}
                      <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl flex flex-col gap-2.5">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-semibold text-slate-500">Live Telemetry & Safety Status</span>
                          <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">Secure Guardian Active</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-baseline gap-1">
                            <span className="text-xl font-bold font-mono text-slate-800">42</span>
                            <span className="text-xs text-slate-500">km/h (Safe Limit)</span>
                          </div>
                          {/* Alert Caution banner based on Luganda language advice */}
                          <div className="bg-amber-100/60 text-amber-900 border border-amber-200 rounded-lg p-2 max-w-[220px]">
                            <p className="text-[10px] font-bold text-amber-950 flex items-center gap-1">
                              <ShieldCheck className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                              Rider Quick Luganda Prompt:
                            </p>
                            <p className="text-[9px] mt-0.5 text-amber-800 italic">"Genda mpola, sebo!" (Please ride carefully, Sir!)</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 4. Payment Gateway Required Screen */}
                  {bookingStatus === 'payment_required' && (
                    <div className="flex flex-col gap-4 animate-fade-in">
                      <div className="bg-amber-50 border border-amber-200 p-3.5 rounded-xl">
                        <h4 className="font-bold text-sm text-amber-950 flex items-center gap-1.5">
                          <Lock className="w-4 h-4 text-amber-700" />
                          Secure Gateway Payment
                        </h4>
                        <p className="text-xs text-amber-900 mt-1">
                          The ride has ended. Kindly complete payment of <strong className="font-mono text-slate-900 font-extrabold">{currentActiveTrip?.totalFare.toLocaleString()} UGX</strong> via Mobile Money Secure API.
                        </p>
                      </div>

                      {/* Payment form */}
                      <div className="flex flex-col gap-3">
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => setCommuterPaymentMethod('mobile_money')}
                            className={`py-2 text-xs rounded-lg font-semibold border flex items-center justify-center gap-1.5 ${
                              commuterPaymentMethod === 'mobile_money'
                                ? 'bg-amber-100 border-amber-300 text-amber-900'
                                : 'bg-slate-50 border-slate-200'
                            }`}
                          >
                            MTN / Airtel Money
                          </button>
                          <button
                            onClick={() => setCommuterPaymentMethod('card')}
                            className={`py-2 text-xs rounded-lg font-semibold border flex items-center justify-center gap-1.5 ${
                              commuterPaymentMethod === 'card'
                                ? 'bg-slate-900 border-slate-900 text-white shadow-sm'
                                : 'bg-slate-50 border-slate-200'
                            }`}
                          >
                            Card Payment
                          </button>
                        </div>

                        {commuterPaymentMethod === 'mobile_money' ? (
                          <div className="flex flex-col gap-2">
                            <label className="text-xs font-semibold text-slate-500">Phone Number for Push Request</label>
                            <div className="flex gap-2">
                              <input
                                type="tel"
                                value={paymentPhone}
                                onChange={(e) => setPaymentPhone(e.target.value)}
                                placeholder="+256 701 ..."
                                className="flex-grow bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500"
                              />
                              <button
                                onClick={triggerOtpRequest}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-3 py-1.5 rounded-lg font-bold transition-all whitespace-nowrap"
                              >
                                {otpSent ? 'Resend' : 'Send Push'}
                              </button>
                            </div>

                            {otpSent && (
                              <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-lg mt-1 flex flex-col gap-2">
                                <span className="text-[10px] text-emerald-800 font-bold">MoMo PIN simulation: Enter "1234" to approve securely:</span>
                                <input
                                  type="password"
                                  value={paymentOTP}
                                  onChange={(e) => setPaymentOTP(e.target.value)}
                                  placeholder="MoMo Wallet PIN"
                                  className="w-full bg-white border border-emerald-300 rounded-lg px-2.5 py-1 text-xs tracking-widest font-mono text-center focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                />
                                <button
                                  onClick={handlePaymentSubmit}
                                  disabled={paymentProcessing}
                                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs py-1.5 rounded-md font-bold mt-1"
                                >
                                  {paymentProcessing ? 'Processing SECURE API...' : 'Confirm Transaction'}
                                </button>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="flex flex-col gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                            <span className="text-[10px] text-slate-500">Secure card processing via Kampala Bank Gateway</span>
                            <input
                              type="text"
                              placeholder="Cardholder Name"
                              className="bg-white border border-slate-200 rounded px-2 py-1 text-xs"
                            />
                            <div className="grid grid-cols-2 gap-1">
                              <input
                                type="text"
                                placeholder="Card Number"
                                className="bg-white border border-slate-200 rounded px-2 py-1 text-xs"
                              />
                              <input
                                type="password"
                                placeholder="CVC"
                                className="bg-white border border-slate-200 rounded px-2 py-1 text-xs"
                              />
                            </div>
                            <button
                              onClick={() => {
                                setPaymentOTP("1234");
                                setOtpSent(true);
                                handlePaymentSubmit();
                              }}
                              className="bg-slate-900 hover:bg-slate-800 text-white text-xs py-1.5 rounded font-bold"
                            >
                              Pay with Secure Card
                            </button>
                          </div>
                        )}

                        {paymentError && (
                          <span className="text-xs text-red-600 font-semibold bg-red-50 p-2 rounded border border-red-200">
                            {paymentError}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* 5. Complete / Feedback Submit screen */}
                  {bookingStatus === 'completed' && (
                    <div className="flex flex-col gap-4 animate-fade-in text-center">
                      {!tripReviewSubmitted ? (
                        <div className="flex flex-col gap-3">
                          <div className="mx-auto bg-emerald-100 text-emerald-800 p-2.5 rounded-full w-12 h-12 flex items-center justify-center">
                            <CheckCircle className="w-6 h-6" />
                          </div>
                          <div>
                            <h4 className="font-bold text-slate-800">MoMo Transaction Approved!</h4>
                            <p className="text-xs text-emerald-700">Thank you for commuting with GreenBoda.</p>
                          </div>

                          {/* Driver Rating Form */}
                          <div className="border-t border-slate-100 pt-3 flex flex-col gap-3">
                            <span className="text-xs font-semibold text-slate-500">Rate Your Ride with {currentActiveTrip?.driverName}</span>
                            <div className="flex justify-center gap-1.5">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                  key={star}
                                  onClick={() => setTripRating(star)}
                                  className="focus:outline-none"
                                >
                                  <Star
                                    className={`w-7 h-7 ${
                                      tripRating >= star ? 'fill-amber-400 stroke-amber-400' : 'stroke-slate-300'
                                    }`}
                                  />
                                </button>
                              ))}
                            </div>

                            <textarea
                              value={tripComment}
                              onChange={(e) => setTripComment(e.target.value)}
                              placeholder="Any comments regarding speed, safety, electric bike performance, etc.?"
                              rows={2}
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                            ></textarea>

                            <button
                              onClick={handleCompleteTripAndRate}
                              className="w-full bg-slate-900 text-white text-xs py-2 rounded-xl font-bold hover:bg-slate-800 transition-all"
                            >
                              Submit Rating & Feedback
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="py-6 flex flex-col items-center justify-center gap-2">
                          <Sparkles className="w-8 h-8 text-emerald-600 animate-spin" />
                          <h4 className="font-bold text-slate-800">Feedback Saved Successfully!</h4>
                          <p className="text-xs text-slate-500">Updating fleet schedules & CO₂ statistics...</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Cancel Button */}
                  {bookingStatus !== 'payment_required' && bookingStatus !== 'completed' && (
                    <button
                      onClick={handleCancelBooking}
                      className="text-xs text-red-600 hover:text-red-700 font-semibold underline text-center"
                    >
                      Cancel Booking Search
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Interactive Vector Route Map Canvas (Columns 6-12) */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-4 flex-grow">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div>
                    <h3 className="font-display font-bold text-slate-800 flex items-center gap-1.5">
                      <Activity className="w-5 h-5 text-emerald-600" />
                      Kampala Real-Time Transit Map
                    </h3>
                    <p className="text-xs text-slate-500">Live coordinates mapping and eco-corridors simulation</p>
                  </div>

                  {/* Route Type optimization switch */}
                  {bookingStatus === 'idle' && (
                    <div className="bg-slate-100 p-1 rounded-xl flex gap-1 border border-slate-200 shadow-inner shrink-0">
                      <button
                        onClick={() => setSelectedRouteType('eco')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all ${
                          selectedRouteType === 'eco'
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'text-slate-600 hover:text-slate-800'
                        }`}
                      >
                        <Leaf className="w-3 h-3" />
                        Eco-Optimized Route
                      </button>
                      <button
                        onClick={() => setSelectedRouteType('standard')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all ${
                          selectedRouteType === 'standard'
                            ? 'bg-slate-900 text-white shadow-sm'
                            : 'text-slate-600 hover:text-slate-800'
                        }`}
                      >
                        <TrendingUp className="w-3 h-3" />
                        Standard Route
                      </button>
                    </div>
                  )}
                </div>

                {/* Route detail metrics banner */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs text-slate-600 font-medium">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold uppercase">Est. Speed Limit</span>
                    <strong className="text-slate-800">45 km/h</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold uppercase">Transit Mode</span>
                    <strong className="text-slate-800">EV Commute</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold uppercase">Traffic Multiplier</span>
                    <strong className="text-slate-800 text-amber-600">
                      {trafficLevel === 'low' ? '1.0x' : trafficLevel === 'moderate' ? '1.2x' : '1.5x'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold uppercase">CO₂ Optimization</span>
                    <strong className="text-emerald-600 flex items-center gap-0.5">
                      <Leaf className="w-3 h-3 text-emerald-500" />
                      -120g CO₂/km
                    </strong>
                  </div>
                </div>

                {/* Interactive HTML5 Canvas Map */}
                <div className="relative border border-slate-200 rounded-xl overflow-hidden bg-slate-100 flex-grow min-h-[360px] sm:min-h-[420px] flex items-center justify-center shadow-inner">
                  <canvas
                    ref={mapCanvasRef}
                    width={560}
                    height={400}
                    className="w-full h-full object-cover max-w-full"
                  />
                  
                  {/* Floating Map Legend */}
                  <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-sm p-2.5 rounded-lg border border-slate-200 text-[10px] flex flex-col gap-1 shadow-md">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                      <span>Departure Location</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                      <span>Commute Destination</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 bg-emerald-500 h-1 rounded"></span>
                      <span>CO₂-Saving Eco Lane Route</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse"></span>
                      <span>Traffic Hotspot (SDG Warning)</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: DRIVER ROSTERS & SCHEDULES */}
        {activeTab === 'schedules' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in">
            {/* Drivers list overview (Columns 1-7) */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
                  <div>
                    <h2 className="text-lg font-display font-bold text-slate-800 flex items-center gap-1.5">
                      <Users className="w-5 h-5 text-emerald-600" />
                      GreenBoda Commnity Fleet
                    </h2>
                    <p className="text-xs text-slate-500">Select any driver to configure dynamic weekly schedules and transit shift logs</p>
                  </div>
                  <button
                    onClick={fetchDrivers}
                    className="text-xs bg-slate-50 border border-slate-200 hover:bg-slate-100 px-2 py-1 rounded-md text-slate-600 flex items-center gap-1"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Sync Fleet
                  </button>
                </div>

                {loadingDrivers ? (
                  <div className="py-12 text-center text-slate-500 text-sm">Querying Driver roster from Central Transit DB...</div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {drivers.map((driver) => (
                      <div
                        key={driver.id}
                        onClick={() => setSelectedDriverId(driver.id)}
                        className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 ${
                          selectedDriverId === driver.id
                            ? 'bg-emerald-50/50 border-emerald-500 shadow-sm ring-1 ring-emerald-500'
                            : 'bg-white border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={driver.avatar}
                            alt={driver.name}
                            className="w-11 h-11 rounded-full object-cover border border-slate-200 shadow-sm"
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-bold text-slate-800 text-sm">{driver.name}</h3>
                              <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase ${
                                driver.status === 'active' ? 'bg-emerald-100 text-emerald-800' :
                                driver.status === 'busy' ? 'bg-amber-100 text-amber-800 animate-pulse' : 'bg-slate-100 text-slate-600'
                              }`}>
                                {driver.status}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 mt-1 text-xs text-slate-500 font-medium">
                              <span className="flex items-center gap-0.5">
                                <Star className="w-3.5 h-3.5 fill-amber-400 stroke-amber-400" />
                                {driver.rating} ({driver.ratingsCount} reviews)
                              </span>
                              <span className="text-slate-300">|</span>
                              <span className="bg-slate-100 px-1.5 py-0.5 rounded font-mono text-[10px]">
                                {driver.plateNumber}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Sustainable Fuel Badge & Carbon metric */}
                        <div className="flex items-center gap-3 self-stretch sm:self-auto justify-between border-t sm:border-t-0 border-slate-100 pt-2 sm:pt-0">
                          <div className="text-right">
                            <span className="text-xs text-slate-500 block">Total Carbon Savings</span>
                            <span className="text-xs font-bold text-emerald-600 font-mono flex items-center justify-end gap-0.5">
                              <Leaf className="w-3 h-3 text-emerald-500 fill-emerald-500/10" />
                              {driver.co2SavedKg.toFixed(1)} kg CO₂
                            </span>
                          </div>

                          <div className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 ${
                            driver.fuelType === 'electric' ? 'bg-emerald-600 text-white' :
                            driver.fuelType === 'hybrid' ? 'bg-emerald-50 border border-emerald-300 text-emerald-900' : 'bg-slate-100 text-slate-800'
                          }`}>
                            <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                            {driver.fuelType === 'electric' ? 'EV' : driver.fuelType === 'hybrid' ? 'Hybrid' : 'Petrol'}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Dynamic Schedule & shift Editor (Columns 8-12) */}
            <div className="lg:col-span-5">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm sticky top-[150px]">
                {selectedDriverId ? (
                  (() => {
                    const selectedDriver = drivers.find(d => d.id === selectedDriverId);
                    if (!selectedDriver) return null;
                    return (
                      <div className="flex flex-col gap-4">
                        <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                          <img
                            src={selectedDriver.avatar}
                            alt=""
                            className="w-10 h-10 rounded-full object-cover"
                          />
                          <div>
                            <h3 className="font-display font-bold text-slate-800">{selectedDriver.name}</h3>
                            <p className="text-xs text-slate-500">Schedule & Shift Logs Manager</p>
                          </div>
                        </div>

                        {/* List of current shifts */}
                        <div>
                          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-2">
                            Assigned Commute Shifts ({selectedDriver.schedule.length})
                          </span>

                          {selectedDriver.schedule.length === 0 ? (
                            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-center text-slate-400 text-xs">
                              No shift logs scheduled for this driver yet. Use the tool below to register.
                            </div>
                          ) : (
                            <div className="flex flex-col gap-1.5">
                              {selectedDriver.schedule.map((shift, idx) => (
                                <div key={idx} className="bg-slate-50 border border-slate-200 p-2.5 rounded-lg flex justify-between items-center">
                                  <span className="text-xs font-semibold text-slate-700">{shift}</span>
                                  <button
                                    onClick={() => handleRemoveShift(idx)}
                                    className="text-slate-400 hover:text-red-600 p-1 rounded-md hover:bg-red-50 transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Add Shift Interface */}
                        <div className="border-t border-slate-100 pt-3.5 flex flex-col gap-2">
                          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                            Schedule New Shift Time
                          </span>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={newShiftText}
                              onChange={(e) => setNewShiftText(e.target.value)}
                              placeholder="e.g., Saturday All Day (08:00-20:00)"
                              className="flex-grow bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white"
                            />
                            <button
                              onClick={handleAddShift}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-3 py-2 rounded-xl font-bold flex items-center gap-1"
                            >
                              <Plus className="w-4 h-4" />
                              Add
                            </button>
                          </div>
                          <span className="text-[10px] text-slate-400">Specify shift daytime hours in Kampala local time to avoid gridlock.</span>
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  <div className="py-12 text-center text-slate-400 text-sm">
                    Select any commuter driver from the fleet list on the left to review schedules.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: LOCAL LANGUAGE SAFETY ASSISTANT */}
        {activeTab === 'safety' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in">
            {/* Explanations & Quick Trigger Phrases (Columns 1-6) */}
            <div className="lg:col-span-6 flex flex-col gap-5">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col gap-4">
                <div>
                  <h2 className="text-lg font-display font-bold text-slate-800 flex items-center gap-1.5">
                    <ShieldCheck className="w-5 h-5 text-emerald-600" />
                    Rider Safety & Peace of Mind Desk
                  </h2>
                  <p className="text-xs text-slate-500">
                    East Africa's first automated dialect interpreter for motorcycle taxi riders. Quickly translate alerts, instruct drivers in local dialects, and communicate during moments of distress.
                  </p>
                </div>

                {/* Local Quick Dialect Phrase Selectors */}
                <div className="flex flex-col gap-2.5">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Quick Dialect Presets</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {safetyPresets.map((preset, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          setSafetyPhrase(preset.phrase);
                          handleCheckSafetyPhrase(preset.phrase);
                        }}
                        className="bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 rounded-xl p-2.5 text-left transition-all"
                      >
                        <span className="text-[11px] font-bold text-slate-700 block mb-1">{preset.label}</span>
                        <p className="text-xs text-slate-500 italic truncate font-mono">"{preset.phrase}"</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Phrase Entry */}
                <div className="border-t border-slate-100 pt-4 flex flex-col gap-2.5">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Type Your Custom Language Safety Phrase</span>
                  <div className="flex flex-col gap-2">
                    <textarea
                      value={safetyPhrase}
                      onChange={(e) => setSafetyPhrase(e.target.value)}
                      placeholder="e.g., Avuga nnyo mbu nze ntya obubenje (Luganda: He is driving too fast, I am scared of an accident)"
                      rows={3}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white font-medium"
                    ></textarea>

                    <button
                      onClick={() => handleCheckSafetyPhrase()}
                      disabled={isEvaluatingSafety}
                      className="bg-slate-900 text-white font-bold py-2.5 rounded-xl hover:bg-slate-800 transition-all text-xs flex items-center justify-center gap-1.5"
                    >
                      {isEvaluatingSafety ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          Evaluating local dialect...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4 text-emerald-400" />
                          AI Safety Dialect Check
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Evaluation Results Drawer (Columns 7-12) */}
            <div className="lg:col-span-6">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm min-h-[300px] flex flex-col justify-between sticky top-[150px]">
                {customPhraseTriggered ? (
                  safetyAssistantOutput ? (
                    <div className="flex flex-col gap-4 animate-fade-in">
                      
                      {/* Identified Language & Translate */}
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-100 pb-3 gap-2">
                        <div>
                          <span className="text-[10px] text-slate-400 uppercase font-semibold">Detected Dialect</span>
                          <strong className="text-sm text-slate-800 block font-bold">{safetyAssistantOutput.detectedLanguage}</strong>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-bold uppercase ${
                          safetyAssistantOutput.isEmergency ? 'bg-red-100 text-red-800 animate-pulse' : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {safetyAssistantOutput.isEmergency ? '🚨 Emergency Risk Detected' : '✅ Standard Safe Commute'}
                        </span>
                      </div>

                      {/* Translations */}
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                        <span className="text-[10px] text-slate-400 block font-semibold uppercase">English Translation</span>
                        <p className="text-xs text-slate-700 italic font-medium mt-1 font-mono">
                          "{safetyAssistantOutput.englishTranslation}"
                        </p>
                      </div>

                      {/* Reassuring local Message */}
                      <div>
                        <span className="text-[10px] text-slate-400 block font-semibold uppercase">Rider Reassurance Warning Voice Prompt</span>
                        <p className="text-xs font-semibold text-emerald-950 bg-emerald-50 border border-emerald-100 p-3 rounded-xl mt-1 leading-relaxed">
                          {safetyAssistantOutput.responseMessage}
                        </p>
                      </div>

                      {/* Custom Actionable instructions */}
                      <div className="flex flex-col gap-1.5">
                        <span className="text-[10px] text-slate-400 block font-semibold uppercase">Rider Actionable Instructions</span>
                        <div className="flex flex-col gap-1.5">
                          {safetyAssistantOutput.recommendedSteps.map((step, idx) => (
                            <div key={idx} className="flex items-start gap-2 text-xs text-slate-600 bg-slate-50/50 p-2 rounded border border-slate-100">
                              <span className="bg-slate-200 text-slate-800 font-bold rounded-full w-4 h-4 text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                                {idx + 1}
                              </span>
                              <span>{step}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Emergency Quick Action buttons */}
                      {safetyAssistantOutput.isEmergency && (
                        <div className="bg-red-50 border border-red-200 p-3 rounded-xl flex items-center justify-between mt-2">
                          <div>
                            <strong className="text-xs text-red-950 block">Coordinate Support Dispatch</strong>
                            <p className="text-[10px] text-red-700">Relaying to Boda traffic Marshals</p>
                          </div>
                          <button
                            onClick={() => alert("SOS Emergency Signal broadcasted to nearby Kampala GreenBoda Marshals and security services.")}
                            className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs px-3 py-1.5 rounded-lg shadow-sm"
                          >
                            DISPATCH EMERGENCY HELP
                          </button>
                        </div>
                      )}

                    </div>
                  ) : (
                    <div className="py-12 flex flex-col items-center justify-center text-center gap-2">
                      <RefreshCw className="w-8 h-8 text-emerald-600 animate-spin" />
                      <span className="text-xs text-slate-500">Querying Kampala Safety Dialect interpreter...</span>
                    </div>
                  )
                ) : (
                  <div className="py-24 text-center text-slate-400 text-sm flex flex-col items-center justify-center gap-3">
                    <HelpCircle className="w-10 h-10 text-slate-300" />
                    <div>
                      <h4 className="font-bold text-slate-700">Interpretation Workspace</h4>
                      <p className="text-xs text-slate-400 max-w-xs mt-1">Select a quick preset or enter a safety alert phrase in Swahili or Luganda on the left to trigger the analysis.</p>
                    </div>
                  </div>
                )}

                {/* Quick note on SDG 11 */}
                <div className="border-t border-slate-100 pt-3 text-[10px] text-slate-400 text-center">
                  Secure local transit empowers communities, contributing to safe, accessible, sustainable cities.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: CITY PLANNER OPERATIONS DASHBOARD */}
        {activeTab === 'operations' && (
          <div className="flex flex-col gap-6 animate-fade-in">
            
            {/* Quick Stat KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <span className="text-xs text-slate-500 block">Fleet Eco Transition</span>
                <span className="text-xl font-bold font-mono text-emerald-600">88%</span>
                <p className="text-[10px] text-slate-400 mt-1">Active Electric Bodas</p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <span className="text-xs text-slate-500 block">Kampala Safety Score</span>
                <span className="text-xl font-bold font-mono text-slate-800">
                  {insights?.safetyScore || 90}/100
                </span>
                <p className="text-[10px] text-slate-400 mt-1">Based on safety alerts</p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <span className="text-xs text-slate-500 block">Transit Satisfaction</span>
                <span className="text-xl font-bold font-mono text-slate-800 flex items-center gap-1">
                  {insights?.operationalRating || 4.5}
                  <Star className="w-4 h-4 fill-amber-400 stroke-amber-400" />
                </span>
                <p className="text-[10px] text-slate-400 mt-1">Overall reviews average</p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <span className="text-xs text-slate-500 block">Total Carbon Offsets</span>
                <span className="text-xl font-bold font-mono text-emerald-600">86.6 kg</span>
                <p className="text-[10px] text-slate-400 mt-1">Toxic emissions avoided</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Left Column: Feedbacks stream & Feedback submit form (Columns 1-7) */}
              <div className="lg:col-span-7 flex flex-col gap-6">
                
                {/* Voices of Kampala Feedback Submit form */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                  <h3 className="font-display font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                    <MessageSquare className="w-5 h-5 text-emerald-600" />
                    Share Transit Feedback
                  </h3>
                  <p className="text-xs text-slate-500 mb-4">Your reviews directly generate AI-powered city-planning operational recommendations.</p>

                  <form onSubmit={handleSubmitFeedback} className="flex flex-col gap-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1">
                        <label className="text-xs font-semibold text-slate-500">Email Address (Optional)</label>
                        <input
                          type="email"
                          value={feedbackEmail}
                          onChange={(e) => setFeedbackEmail(e.target.value)}
                          placeholder="your.email@gmail.com"
                          className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-xs font-semibold text-slate-500">Feedback Category</label>
                        <select
                          value={feedbackCategory}
                          onChange={(e) => setFeedbackCategory(e.target.value as any)}
                          className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white"
                        >
                          <option value="safety">Safety Check</option>
                          <option value="driver">Driver rating</option>
                          <option value="pricing">Fare & Surge Pricing</option>
                          <option value="route">Route & Traffic Jam</option>
                          <option value="general">General suggestion</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 my-1">
                      <span className="text-xs font-semibold text-slate-500">Assign Rating Stars:</span>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setFeedbackRating(star)}
                            className="focus:outline-none"
                          >
                            <Star
                              className={`w-5 h-5 ${
                                feedbackRating >= star ? 'fill-amber-400 stroke-amber-400' : 'stroke-slate-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-semibold text-slate-500">Your Suggestion / Comment</label>
                      <textarea
                        value={feedbackComment}
                        onChange={(e) => setFeedbackComment(e.target.value)}
                        placeholder="e.g., Gridlocks are terrible at Clock Tower roundabout. Can we designate special EV Boda priority lanes?"
                        rows={3}
                        required
                        className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white font-medium"
                      ></textarea>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmittingFeedback}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 rounded-xl transition-all text-xs flex items-center justify-center gap-1"
                    >
                      {isSubmittingFeedback ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          Submitting and analyzing with Gemini AI...
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          Submit Citizen Feedback
                        </>
                      )}
                    </button>

                    {feedbackSuccessMessage && (
                      <div className="bg-emerald-50 text-emerald-800 text-xs p-2.5 rounded-lg border border-emerald-200 font-medium">
                        {feedbackSuccessMessage}
                      </div>
                    )}
                  </form>
                </div>

                {/* Feedback Stream List */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Community Feedback Stream</span>
                    <button
                      onClick={fetchFeedbacks}
                      className="text-xs text-emerald-600 font-semibold hover:underline"
                    >
                      Refresh Feedbacks
                    </button>
                  </div>

                  {loadingFeedbacks ? (
                    <div className="text-center py-6 text-slate-400 text-xs">Syncing feedbacks stream...</div>
                  ) : (
                    <div className="flex flex-col gap-3 max-h-[400px] overflow-y-auto pr-1">
                      {feedbacks.map((item) => (
                        <div key={item.id} className="p-3 bg-slate-50/50 rounded-xl border border-slate-200 flex flex-col gap-2">
                          <div className="flex justify-between items-start gap-2">
                            <div>
                              <span className="text-xs font-bold text-slate-700 font-mono">{item.userEmail}</span>
                              <span className="text-[10px] text-slate-400 block">
                                {new Date(item.timestamp).toLocaleDateString()} at {new Date(item.timestamp).toLocaleTimeString()}
                              </span>
                            </div>

                            {/* Sentiment Badges */}
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full ${
                                item.sentiment === 'positive' ? 'bg-emerald-100 text-emerald-800' :
                                item.sentiment === 'negative' ? 'bg-red-100 text-red-800' : 'bg-slate-100 text-slate-600'
                              }`}>
                                {item.sentiment}
                              </span>
                              <span className="text-xs bg-white px-1.5 py-0.5 rounded border border-slate-200 flex items-center gap-0.5 font-bold">
                                {item.rating}
                                <Star className="w-3 h-3 fill-amber-400 stroke-amber-400" />
                              </span>
                            </div>
                          </div>

                          <p className="text-xs text-slate-600 font-medium italic">"{item.comment}"</p>

                          {/* AI Action Summary Badge */}
                          {item.aiSummary && (
                            <div className="bg-white/80 border border-slate-200 p-2 rounded-lg text-[11px] text-emerald-950 flex items-center gap-1">
                              <Sparkles className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                              <span><strong>Gemini operational tag:</strong> {item.aiSummary}</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: AI Aggregated Operational Insights (Columns 8-12) */}
              <div className="lg:col-span-5 flex flex-col gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm sticky top-[150px] flex flex-col gap-4">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                    <div>
                      <h3 className="font-display font-bold text-slate-800 flex items-center gap-1.5">
                        <Sparkles className="w-5 h-5 text-emerald-600 animate-pulse" />
                        AI Operational Analyzer
                      </h3>
                      <p className="text-xs text-slate-500 font-sans">SDG 11 Sustainable Cities Synthesized Insights</p>
                    </div>
                    <button
                      onClick={fetchInsights}
                      className="text-xs text-slate-400 hover:text-emerald-600 p-1 rounded-md"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  </div>

                  {insights ? (
                    <div className="flex flex-col gap-4 animate-fade-in text-xs">
                      
                      {/* Overall Trends analysis */}
                      <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl">
                        <span className="text-[10px] text-slate-400 font-semibold block uppercase mb-1">Commuter Sentiment Analysis</span>
                        <p className="text-slate-700 font-medium leading-relaxed italic">
                          "{insights.overallSentiment}"
                        </p>
                      </div>

                      {/* Hotspots Reported List */}
                      <div>
                        <span className="text-[10px] text-slate-400 font-semibold block uppercase mb-1.5">Kampala Traffic Gridlocks</span>
                        <div className="flex flex-wrap gap-1.5">
                          {insights.hotspots.map((spot, i) => (
                            <span key={i} className="bg-red-50 text-red-800 border border-red-200 px-2 py-1 rounded font-semibold text-[10px] flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                              {spot}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Top Complaints */}
                      <div>
                        <span className="text-[10px] text-slate-400 font-semibold block uppercase mb-1.5">Top Citizen Complaints</span>
                        <div className="flex flex-col gap-2">
                          {insights.topComplaints.map((item, i) => (
                            <div key={i} className="bg-amber-50 text-amber-950 border border-amber-200 rounded-lg p-2.5">
                              {item}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Proposed City Fixes */}
                      <div>
                        <span className="text-[10px] text-slate-400 font-semibold block uppercase mb-1.5">Proposed Urban Planning Fixes</span>
                        <div className="flex flex-col gap-2">
                          {insights.proposedFixes.map((item, i) => (
                            <div key={i} className="bg-emerald-50 text-emerald-950 border border-emerald-200 rounded-lg p-2.5 flex items-start gap-1.5">
                              <Leaf className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                              <span>{item}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                    </div>
                  ) : (
                    <div className="py-12 text-center text-slate-400">Loading compiled insights...</div>
                  )}
                </div>
              </div>

            </div>

          </div>
        )}

      </main>

      {/* Sustainable footer banner */}
      <footer className="bg-slate-900 text-slate-400 py-6 border-t border-slate-800 mt-auto text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-center sm:text-left">
          <div>
            <span className="font-bold text-slate-300">GreenBoda Transit & Safety Portal</span>
            <p className="text-[11px] mt-1 text-slate-500">Supporting United Nations Sustainable Development Goal 11: Sustainable Cities & Communities.</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="bg-slate-800 px-2.5 py-1 rounded text-slate-300 font-mono text-[10px]">Kampala Area Fleet</span>
            <span className="text-slate-600">|</span>
            <span className="text-slate-500">Offline-first backup configured with Gemini API integration.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
