/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { Driver, Trip, Feedback, OperationalInsight, SafetyAssistantResponse } from "./src/types";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// In-Memory Database State
const drivers: Driver[] = [
  {
    id: "drv_01",
    name: "Mugisha John",
    phone: "+256 701 555 123",
    status: "active",
    rating: 4.8,
    ratingsCount: 142,
    schedule: ["Monday Morning (06:00-14:00)", "Tuesday Morning (06:00-14:00)", "Wednesday Morning (06:00-14:00)", "Thursday Evening (14:00-22:00)"],
    currentLocation: { lat: 0.3136, lng: 32.5811 }, // Kampala Hill
    avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&h=150&fit=crop&q=80",
    plateNumber: "UEE 234P",
    co2SavedKg: 18.5,
    fuelType: "electric"
  },
  {
    id: "drv_02",
    name: "Ssewankambo David",
    phone: "+256 782 444 987",
    status: "active",
    rating: 4.9,
    ratingsCount: 204,
    schedule: ["Monday Evening (14:00-22:00)", "Wednesday Evening (14:00-22:00)", "Friday Morning (06:00-14:00)", "Saturday Morning (06:00-14:00)"],
    currentLocation: { lat: 0.3156, lng: 32.5911 }, // Nakasero
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&q=80",
    plateNumber: "UEG 819B",
    co2SavedKg: 24.3,
    fuelType: "electric"
  },
  {
    id: "drv_03",
    name: "Nansubuga Florence",
    phone: "+256 752 999 812",
    status: "active",
    rating: 4.7,
    ratingsCount: 96,
    schedule: ["Thursday Morning (06:00-14:00)", "Friday Evening (14:00-22:00)", "Saturday All Day (08:00-20:00)", "Sunday Afternoon (12:00-18:00)"],
    currentLocation: { lat: 0.3060, lng: 32.5695 }, // Mengo
    avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&h=150&fit=crop&q=80",
    plateNumber: "UEK 112L",
    co2SavedKg: 0.0, // Petrol driver starting eco transition
    fuelType: "petrol"
  },
  {
    id: "drv_04",
    name: "Kamau Peter",
    phone: "+254 712 345 678",
    status: "offline",
    rating: 4.6,
    ratingsCount: 110,
    schedule: ["Tuesday Evening (14:00-22:00)", "Thursday Evening (14:00-22:00)", "Friday Night (18:00-02:00)"],
    currentLocation: { lat: 0.3200, lng: 32.5700 }, // Kololo
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop&q=80",
    plateNumber: "KMD 920J",
    co2SavedKg: 8.7,
    fuelType: "hybrid"
  },
  {
    id: "drv_05",
    name: "Auma Brenda",
    phone: "+256 777 888 111",
    status: "active",
    rating: 4.95,
    ratingsCount: 315,
    schedule: ["Monday Morning (06:00-14:00)", "Tuesday Evening (14:00-22:00)", "Wednesday Evening (14:00-22:00)", "Friday Morning (06:00-14:00)"],
    currentLocation: { lat: 0.3292, lng: 32.5950 }, // Bukoto
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&h=150&fit=crop&q=80",
    plateNumber: "UEM 441A",
    co2SavedKg: 35.1,
    fuelType: "electric"
  }
];

let trips: Trip[] = [
  {
    id: "trip_001",
    commuterId: "commuter_01",
    driverId: "drv_01",
    driverName: "Mugisha John",
    driverPhone: "+256 701 555 123",
    driverPlate: "UEE 234P",
    startName: "Kampala Central Station",
    endName: "Makerere University",
    startCoords: { lat: 0.3136, lng: 32.5811 },
    endCoords: { lat: 0.3290, lng: 32.5710 },
    distanceKm: 3.2,
    baseFare: 3500,
    surgeFactor: 1.0,
    totalFare: 3500,
    trafficLevel: "low",
    status: "completed",
    timestamp: new Date(Date.now() - 3600000).toISOString(),
    paymentMethod: "mobile_money",
    paymentStatus: "paid",
    routeCoordinates: [
      { lat: 0.3136, lng: 32.5811 },
      { lat: 0.3200, lng: 32.5760 },
      { lat: 0.3290, lng: 32.5710 }
    ]
  },
  {
    id: "trip_002",
    commuterId: "commuter_01",
    driverId: "drv_02",
    driverName: "Ssewankambo David",
    driverPhone: "+256 782 444 987",
    driverPlate: "UEG 819B",
    startName: "Nakasero Market",
    endName: "Acacia Mall",
    startCoords: { lat: 0.3156, lng: 32.5911 },
    endCoords: { lat: 0.3345, lng: 32.5972 },
    distanceKm: 2.8,
    baseFare: 3000,
    surgeFactor: 1.3,
    totalFare: 3900,
    trafficLevel: "moderate",
    status: "completed",
    timestamp: new Date(Date.now() - 7200000).toISOString(),
    paymentMethod: "cash",
    paymentStatus: "paid",
    routeCoordinates: [
      { lat: 0.3156, lng: 32.5911 },
      { lat: 0.3250, lng: 32.5940 },
      { lat: 0.3345, lng: 32.5972 }
    ]
  }
];

let feedbacks: Feedback[] = [
  {
    id: "fb_01",
    userEmail: "commuter.joe@gmail.com",
    rating: 5,
    comment: "The driver Ssewankambo rode really carefully and used an electric boda which is amazing for the city air! Quiet and no smoke.",
    category: "driver",
    sentiment: "positive",
    aiSummary: "Praise for careful driving and electric motor eco-friendliness.",
    timestamp: new Date(Date.now() - 14400000).toISOString()
  },
  {
    id: "fb_02",
    userEmail: "commuter.sarah@yahoo.com",
    rating: 2,
    comment: "Heavy traffic jam around Kampala Road caused a lot of delay, and the pricing surged way too high. We need better route options to avoid gridlocks.",
    category: "pricing",
    sentiment: "negative",
    aiSummary: "Frustration regarding traffic delays and high surge pricing around Kampala Road.",
    timestamp: new Date(Date.now() - 28800000).toISOString()
  },
  {
    id: "fb_03",
    userEmail: "boda.safety.watcher@org.ug",
    rating: 4,
    comment: "Excellent safety features with the local language assistant. Luganda warning voice prompts make me feel much more protected while riding.",
    category: "safety",
    sentiment: "positive",
    aiSummary: "Highly positive feedback on Luganda safety helper and rider peace of mind.",
    timestamp: new Date(Date.now() - 43200000).toISOString()
  }
];

let latestOperationalInsight: OperationalInsight = {
  overallSentiment: "Generally positive, with notable enthusiasm for electric bodas. Commuters raise concerns about pricing during peak hours and heavy traffic spots.",
  safetyScore: 88,
  operationalRating: 4.4,
  topComplaints: [
    "Traffic delays on Kampala Road and Clock Tower junction.",
    "High surge multipliers during afternoon school-run times."
  ],
  proposedFixes: [
    "Increase priority routing around Kololo and Acacia routes during peak hours.",
    "Promote transition of petrol bodas to Electric with rental subsidies to keep fuel costs lower and prices stable."
  ],
  hotspots: ["Kampala Road", "Wandegeya Traffic Lights", "Clock Tower Roundabout"]
};

// HELPER: Calculate dynamic surge based on current active/busy ratio or simulated conditions
function calculateCurrentSurge(trafficLevel: string) {
  let multiplier = 1.0;
  if (trafficLevel === "moderate") multiplier += 0.2;
  if (trafficLevel === "heavy") multiplier += 0.5;
  
  // High demand times simulation (8-10am, 5-7pm)
  const hour = new Date().getHours();
  if ((hour >= 8 && hour <= 10) || (hour >= 17 && hour <= 19)) {
    multiplier += 0.25;
  }
  
  // Busy driver simulation: if more than 50% active drivers are busy
  const activeCount = drivers.filter(d => d.status === "active" || d.status === "busy").length;
  const busyCount = drivers.filter(d => d.status === "busy").length;
  if (activeCount > 0 && busyCount / activeCount > 0.5) {
    multiplier += 0.15;
  }

  return Math.round(multiplier * 10) / 10;
}

// ==========================================
// API ENDPOINTS
// ==========================================

// Get all drivers
app.get("/api/drivers", (req, res) => {
  res.json(drivers);
});

// Update driver schedule
app.post("/api/drivers/schedule", (req, res) => {
  const { driverId, schedule } = req.body;
  const driver = drivers.find(d => d.id === driverId);
  if (!driver) {
    return res.status(404).json({ error: "Driver not found" });
  }
  driver.schedule = schedule;
  res.json({ success: true, driver });
});

// Calculate Dynamic Fare & Route Optimization
app.post("/api/trips/calculate", (req, res) => {
  const { startCoords, endCoords, trafficLevel = "low" } = req.body;
  
  // Calculate Euclidean distance as a proxy for city street distance
  const dx = (endCoords.lng - startCoords.lng) * 111.32; // ~111.32 km per degree lng
  const dy = (endCoords.lat - startCoords.lat) * 110.57; // ~110.57 km per degree lat
  const distanceKm = Math.round(Math.sqrt(dx * dx + dy * dy) * 10) / 10 || 1.5;

  const baseRate = 1500; // 1500 UGX base rate
  const ratePerKm = 1000; // 1000 UGX per km
  const baseFare = baseRate + (ratePerKm * distanceKm);
  const surgeFactor = calculateCurrentSurge(trafficLevel);
  const totalFare = Math.round(baseFare * surgeFactor);

  // Simulated traffic route optimization
  // Generating intermediate points with an "Eco-route" that avoids main traffic spots
  const midLat = (startCoords.lat + endCoords.lat) / 2;
  const midLng = (startCoords.lng + endCoords.lng) / 2;
  
  // Standard (Fastest but congested) Route
  const standardRoute = [
    startCoords,
    { lat: midLat + 0.002, lng: midLng + 0.001 },
    endCoords
  ];

  // Optimized Eco-Route (Eco-boda priority lane, avoids congestion)
  const ecoRoute = [
    startCoords,
    { lat: midLat - 0.003, lng: midLng - 0.002 },
    endCoords
  ];

  // Estimate co2 saved if electric/hybrid is chosen (0.12 kg CO2 saved per km over standard 150cc petrol boda)
  const co2SavingPotential = Math.round(distanceKm * 0.12 * 100) / 100;

  res.json({
    distanceKm,
    baseFare,
    surgeFactor,
    totalFare,
    ecoRoute,
    standardRoute,
    co2SavingPotential,
    trafficLevel
  });
});

// Book a Boda Trip
app.post("/api/trips/book", (req, res) => {
  const { commuterId, startName, endName, startCoords, endCoords, distanceKm, totalFare, paymentMethod, driverId } = req.body;
  
  // Find an available driver (either specific requested or first active)
  let assignedDriver = drivers.find(d => d.id === driverId && d.status === "active");
  if (!assignedDriver) {
    assignedDriver = drivers.find(d => d.status === "active");
  }

  if (!assignedDriver) {
    return res.status(400).json({ error: "No available bodas at the moment. Please try again shortly." });
  }

  // Set driver to busy
  assignedDriver.status = "busy";

  const newTrip: Trip = {
    id: `trip_${Math.random().toString(36).substr(2, 9)}`,
    commuterId,
    driverId: assignedDriver.id,
    driverName: assignedDriver.name,
    driverPhone: assignedDriver.phone,
    driverPlate: assignedDriver.plateNumber,
    startName,
    endName,
    startCoords,
    endCoords,
    distanceKm,
    baseFare: Math.round(totalFare / 1.2),
    surgeFactor: 1.2,
    totalFare,
    trafficLevel: "moderate",
    status: "pending",
    timestamp: new Date().toISOString(),
    paymentMethod,
    paymentStatus: "pending",
    routeCoordinates: [
      startCoords,
      { lat: (startCoords.lat + endCoords.lat)/2, lng: (startCoords.lng + endCoords.lng)/2 },
      endCoords
    ]
  };

  trips.push(newTrip);
  res.json({ success: true, trip: newTrip });
});

// Secure Payment Simulation (Mobile Money / Wallet Gateway with verification step)
app.post("/api/trips/pay", (req, res) => {
  const { tripId, otpCode, phoneNumber } = req.body;

  const trip = trips.find(t => t.id === tripId);
  if (!trip) {
    return res.status(404).json({ error: "Trip record not found" });
  }

  // Simple secure validation simulation
  if (otpCode && otpCode !== "1234") {
    trip.paymentStatus = "failed";
    return res.status(400).json({ error: "Invalid payment authorization PIN. Transaction declined." });
  }

  trip.paymentStatus = "paid";
  res.json({ success: true, trip });
});

// Complete Trip and submit Rating
app.post("/api/trips/complete", (req, res) => {
  const { tripId, rating, feedbackComment } = req.body;

  const trip = trips.find(t => t.id === tripId);
  if (!trip) {
    return res.status(404).json({ error: "Trip not found" });
  }

  trip.status = "completed";
  
  // Free the driver
  const driver = drivers.find(d => d.id === trip.driverId);
  if (driver) {
    driver.status = "active";
    // Update driver's metric
    if (driver.fuelType === "electric" || driver.fuelType === "hybrid") {
      driver.co2SavedKg += Math.round(trip.distanceKm * 0.12 * 10) / 10;
    }
    // Update driver's rating
    if (rating) {
      const totalStars = (driver.rating * driver.ratingsCount) + rating;
      driver.ratingsCount += 1;
      driver.rating = Math.round((totalStars / driver.ratingsCount) * 100) / 100;
    }
  }

  res.json({ success: true, trip });
});

// Submit Community Feedback
app.post("/api/feedback", async (req, res) => {
  const { userEmail, rating, comment, category } = req.body;

  try {
    // Call Gemini 3.5-flash to analyze sentiment, categorize and generate short action summary
    const prompt = `Analyze this user feedback for our Eco-friendly Boda Boda transport app in Kampala.
    User comment: "${comment}"
    Provided rating: ${rating}/5
    Provide your analysis as a strict JSON matching this structure:
    {
      "sentiment": "positive" | "neutral" | "negative",
      "aiSummary": "1-sentence summary of the main pain point or praise",
      "category": "safety" | "driver" | "pricing" | "route" | "general"
    }`;

    let sentiment: 'positive' | 'neutral' | 'negative' = 'neutral';
    let aiSummary = "Feedback submitted and pending analysis.";
    let finalCategory = category || 'general';

    if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY") {
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              sentiment: { type: Type.STRING, enum: ["positive", "neutral", "negative"] },
              aiSummary: { type: Type.STRING },
              category: { type: Type.STRING, enum: ["safety", "driver", "pricing", "route", "general"] }
            },
            required: ["sentiment", "aiSummary", "category"]
          }
        }
      });

      if (response.text) {
        const parsed = JSON.parse(response.text.trim());
        sentiment = parsed.sentiment;
        aiSummary = parsed.aiSummary;
        finalCategory = parsed.category;
      }
    } else {
      // Fallback heuristics if API Key not set yet
      const commentLower = comment.toLowerCase();
      if (commentLower.includes("slow") || commentLower.includes("traffic") || commentLower.includes("delay")) {
        category || 'route';
        sentiment = 'negative';
        aiSummary = "Delay reported due to traffic conditions.";
      } else if (commentLower.includes("expensive") || commentLower.includes("price") || commentLower.includes("charge")) {
        category || 'pricing';
        sentiment = 'negative';
        aiSummary = "High prices and surge dissatisfaction.";
      } else if (commentLower.includes("great") || commentLower.includes("good") || commentLower.includes("excellent") || commentLower.includes("safe")) {
        sentiment = 'positive';
        aiSummary = "Rider expressed strong satisfaction with safety and convenience.";
      }
    }

    const newFeedback: Feedback = {
      id: `fb_${Math.random().toString(36).substr(2, 9)}`,
      userEmail: userEmail || "anonymous@ecoboda.ug",
      rating,
      comment,
      category: finalCategory,
      sentiment,
      aiSummary,
      timestamp: new Date().toISOString()
    };

    feedbacks.unshift(newFeedback);

    // Dynamic operational insights synthesis simulation or trigger
    rebuildOperationalInsights();

    res.json({ success: true, feedback: newFeedback });
  } catch (error) {
    console.error("Error analyzing feedback:", error);
    // Submit fallback anyway
    const newFeedback: Feedback = {
      id: `fb_${Math.random().toString(36).substr(2, 9)}`,
      userEmail: userEmail || "anonymous@ecoboda.ug",
      rating,
      comment,
      category: category || 'general',
      sentiment: rating >= 4 ? 'positive' : rating <= 2 ? 'negative' : 'neutral',
      aiSummary: comment.substring(0, 60) + "...",
      timestamp: new Date().toISOString()
    };
    feedbacks.unshift(newFeedback);
    res.json({ success: true, feedback: newFeedback });
  }
});

// Rebuild aggregated insights based on current feedback list
async function rebuildOperationalInsights() {
  if (feedbacks.length === 0) return;

  const totalFeedbacksText = feedbacks.map(f => `[${f.category} - ${f.rating} Stars]: ${f.comment}`).join("\n");
  
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY") {
    try {
      const prompt = `You are a city traffic planner and transit manager for Kampala/Nairobi. 
      Analyze the following community feedback comments gathered from citizens riding our ecological Boda Boda network:
      ${totalFeedbacksText}
      
      Extract precise, actionable transit insights to support SDG 11 (Sustainable Cities and Communities).
      Output as strict JSON matching this structure:
      {
        "overallSentiment": "Detailed analysis of recent commuter trends",
        "safetyScore": <number from 0 to 100 based on safety ratings>,
        "operationalRating": <average rating number>,
        "topComplaints": ["complaint 1", "complaint 2", ...],
        "proposedFixes": ["city planner suggestion 1", "suggestion 2", ...],
        "hotspots": ["hotspot locality 1", "locality 2", ...]
      }`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallSentiment: { type: Type.STRING },
              safetyScore: { type: Type.INTEGER },
              operationalRating: { type: Type.NUMBER },
              topComplaints: { type: Type.ARRAY, items: { type: Type.STRING } },
              proposedFixes: { type: Type.ARRAY, items: { type: Type.STRING } },
              hotspots: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["overallSentiment", "safetyScore", "operationalRating", "topComplaints", "proposedFixes", "hotspots"]
          }
        }
      });

      if (response.text) {
        latestOperationalInsight = JSON.parse(response.text.trim());
      }
    } catch (e) {
      console.error("Failed to generate AI insights on-the-fly:", e);
    }
  } else {
    // Standard heuristics fallback
    const avgRating = feedbacks.reduce((acc, f) => acc + f.rating, 0) / feedbacks.length;
    const safetyCount = feedbacks.filter(f => f.category === 'safety').length;
    const safetyAvg = feedbacks.filter(f => f.category === 'safety').reduce((acc, f) => acc + f.rating, 0) / (safetyCount || 1);
    
    latestOperationalInsight = {
      overallSentiment: `Commuters report ${Math.round(avgRating * 10) / 10} out of 5 stars average. Strong positive feedback for EV carbon tracking, some localized safety warnings.`,
      safetyScore: Math.round((safetyAvg || 4.2) * 20),
      operationalRating: Math.round(avgRating * 10) / 10,
      topComplaints: [
        "Congestion peaks around school dismissals and torrential afternoon rains.",
        "A few requests for mandatory second helmet hygiene covers."
      ],
      proposedFixes: [
        "Introduce dynamic pricing caps to prevent excessive rates during high rainfall.",
        "Add localized voice safety reminders in English and Luganda when rider accelerates."
      ],
      hotspots: ["Kampala Road", "Nakasero", "Makerere Main Gate"]
    };
  }
}

// Get Feedbacks list
app.get("/api/feedback", (req, res) => {
  res.json(feedbacks);
});

// Get AI Insights
app.get("/api/insights", async (req, res) => {
  res.json(latestOperationalInsight);
});

// Trigger Local Language Safety Assistant (Swahili, Luganda, Sheng, English, etc.)
app.post("/api/safety/assistant", async (req, res) => {
  const { phrase, riderName = "Commuter" } = req.body;

  if (!phrase || phrase.trim() === "") {
    return res.status(400).json({ error: "Safety assistance phrase is required." });
  }

  const prompt = `You are an AI-powered local transit safety assistant for motorcycle taxi riders in East Africa (Uganda, Kenya, Tanzania).
  The rider just typed/said this emergency/alert phrase: "${phrase}".
  
  Translate it, detect the language, determine if it is a genuine emergency (accident, assault, high speed, unsafe driver, reckless behavior, lost, or rider feeling cornered), and provide a highly practical response.
  
  Please provide your analysis in strict JSON matching the following schema:
  {
    "detectedLanguage": "Detect language, e.g., Swahili, Luganda, Sheng, English, etc.",
    "englishTranslation": "Exact English translation of the phrase",
    "responseMessage": "A comforting, clear, reassuring message in the original language to comfort the rider.",
    "isEmergency": true | false,
    "recommendedSteps": ["Step 1: e.g., Ask driver to slow down immediately using the Luganda word 'genda mpola'", "Step 2", "Step 3"]
  }`;

  try {
    if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY") {
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedLanguage: { type: Type.STRING },
              englishTranslation: { type: Type.STRING },
              responseMessage: { type: Type.STRING },
              isEmergency: { type: Type.BOOLEAN },
              recommendedSteps: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["detectedLanguage", "englishTranslation", "responseMessage", "isEmergency", "recommendedSteps"]
          }
        }
      });

      if (response.text) {
        const parsed: SafetyAssistantResponse = JSON.parse(response.text.trim());
        return res.json(parsed);
      }
    }

    // Heuristics Fallback if API Key not set
    const p = phrase.toLowerCase();
    let detectedLanguage = "English";
    let englishTranslation = phrase;
    let responseMessage = "We are monitoring your ride. Stay calm.";
    let isEmergency = false;
    let recommendedSteps = ["Stay on well-lit main roads.", "Check rider's speed and tap safety alert."];

    if (p.includes("nnyamba") || p.includes("yamba") || p.includes("nnyo") || p.includes("avuga")) {
      detectedLanguage = "Luganda (Uganda)";
      isEmergency = p.includes("nnyamba") || p.includes("bubise") || p.includes("avuga bubi");
      englishTranslation = p.includes("avuga bubi") ? "He is riding very badly/recklessly!" : "Help me!";
      responseMessage = "Tutegeese ku nsonga eno. Ggenda mpolampola, oba gamba omugoba 'Genda mpola'.";
      recommendedSteps = [
        "Ask driver to slow down: 'Gamba omugoba nti: Genda mpola!'",
        "We are broadcasting your GPS location to the support command centre.",
        "If you feel immediate danger, press the RED SOS trigger on the app."
      ];
    } else if (p.includes("nisaidie") || p.includes("haraka") || p.includes("pole") || p.includes("mwendokasi")) {
      detectedLanguage = "Swahili (East Africa)";
      isEmergency = p.includes("nisaidie") || p.includes("mwendokasi");
      englishTranslation = p.includes("mwendokasi") ? "He's driving too fast!" : "Help me / Assist me!";
      responseMessage = "Tuko hapa kukusaidia. Mwambie dereva: 'Punguza mwendo tafadhali'.";
      recommendedSteps = [
        "Ask driver to decelerate: 'Mwambie dereva: Punguza mwendo tafadhali'.",
        "Your live safety route is being shared with EcoBoda central command.",
        "Press emergency dispatch to coordinate with local boda traffic marshals."
      ];
    } else if (p.includes("help") || p.includes("fast") || p.includes("scared") || p.includes("danger")) {
      detectedLanguage = "English";
      isEmergency = p.includes("help") || p.includes("danger") || p.includes("fast");
      englishTranslation = phrase;
      responseMessage = "We've received your concern. We are actively tracking your route.";
      recommendedSteps = [
        "Politely ask the rider to decelerate: 'Please slow down a bit'.",
        "Your GPS coordinates are securely locked with security teams.",
        "Prepare to alight at the nearest security kiosk or fuel station."
      ];
    }

    const fallbackResponse: SafetyAssistantResponse = {
      detectedLanguage,
      englishTranslation,
      responseMessage,
      isEmergency,
      recommendedSteps
    };

    res.json(fallbackResponse);
  } catch (error) {
    console.error("Error in safety assistant API:", error);
    res.status(500).json({ error: "Failed to generate safety response. Please use direct emergency contacts." });
  }
});


// ==========================================
// VITE DEV SERVER OR STATIC SERVING
// ==========================================

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
