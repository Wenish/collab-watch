# Collaborative Short-Video Watch — App Description

## Overview
This application allows users to **watch and explore short videos together in real time**.  
When people join a shared room, everyone sees **the same video at the same time**, and when the current controller scrolls to the next video, **all participants automatically follow**.  
The experience feels like collaboratively scrolling through a short-video feed with friends.

---

## Core Concept
Users join a **room** where short videos (max. ~30 seconds) are displayed one after another.  
The room has one shared "current video" state, so all participants see:

- the same video content  
- the same progression through the feed  
- the same controller state (who can scroll)  

The system synchronizes the group’s viewing experience across all connected users.

---

## Main Features

### 🔹 Real-Time Synchronized Browsing
- Every user in a room always sees the **same video index**.  
- When the controller changes the video, all other clients update instantly.  
- The video list and order are the same for everyone.

---

### 🔹 Rooms
- Users can create or join rooms via a unique URL (`/room/{roomId}`).
- Each user receives a temporary name (e.g., *Guest-1234*).
- All users in the room appear in a member list.

---

### 🔹 Control Modes
There are two modes that determine who can scroll/change the video:

#### **1. Single Controller Mode**
- Only *one* user (usually the room owner) can control the feed.
- All others are passive viewers.

#### **2. Turn-Based Mode**
- Control automatically rotates between participants.
- Every user gets a turn for a configurable duration (e.g., 3 minutes).
- Rotation is calculated using:
  - a shared timestamp (`turnsStartAt`)
  - the turn duration  
  - the list of room members  

This ensures a predictable and fair controller rotation.

---

### 🔹 Shared Room Settings
All participants can modify room settings:
- Switch control mode (`single` ↔ `turns`)
- Adjust turn duration (in seconds)

Changes propagate to everyone immediately.

---

### 🔹 Member Presence
A sidebar shows:
- All users currently in the room  
- Who is the **room owner**  
- Who is the **current controller**  
- Which entry represents **you**  

---

### 🔹 Short Video Feed
- Videos are short (max 30s).
- Only the **video index** is synchronized (not the timestamp).  
- Future upgrades may include synchronized playback time, reactions, and comments.

---

## Technical Notes (High-Level Implementation)
- Built with **Next.js (App Router)** and **TypeScript**
- Styled with **Tailwind CSS**
- Uses an **in-memory room store** for state on the server
- Uses **polling** to sync state every second (can later be replaced with WebSockets)
- Room logic (members, control mode, video index) is maintained server-side

---

## Summary
This app provides a foundation for a **shared, synchronized short-video discovery experience**.  
It enables groups to:

- Watch together  
- Scroll together  
- Explore content together  

Whether used for fun, social viewing, or collaborative content curation, the system is designed to be simple, predictable, and ready to expand into a full real-time social platform.
