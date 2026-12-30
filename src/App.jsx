import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  doc,
  setDoc,
  onSnapshot,
  collection,
} from 'firebase/firestore';

// ==========================================
// 1. Firebase 연결 설정 (전 가족 전용)
// ==========================================
const firebaseConfig = {
  apiKey: 'AIzaSyC7ZknyjQEERKRS-uQ_Q3L-OWYDnuU-kwM',
  authDomain: 'jeon-family.firebaseapp.com',
  projectId: 'jeon-family',
  storageBucket: 'jeon-family.firebasestorage.app',
  messagingSenderId: '822320156154',
  appId: '1:822320156154:web:30ece672d96aa3de922843',
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// ==========================================
// 2. 기본 데이터 (가족, 설문, 명소 8곳)
// ==========================================
const FAMILY_MEMBERS = [
  { id: 'dad', name: '아빠', emoji: '🧔', color: '#0284c7', bg: '#e0f2fe' },
  { id: 'mom', name: '엄마', emoji: '👩', color: '#ea580c', bg: '#ffedd5' },
  { id: 'sibling', name: '동생', emoji: '🧑', color: '#16a34a', bg: '#dcfce7' },
  { id: 'me', name: '나', emoji: '😎', color: '#9333ea', bg: '#f3e8ff' },
];

const SURVEY_QUESTIONS = [
  {
    id: 'pace',
    question: '선호하는 여행 일정 스타일은?',
    options: [
      { value: 'relaxed', label: '여유롭게 힐링 (하루 2~3곳)' },
      { value: 'balanced', label: '적당히 알차게 (하루 4~5곳)' },
      { value: 'packed', label: '뽕 뽑는 핵심 투어 (오픈런!)' },
    ],
  },
  {
    id: 'focus',
    question: '여행에서 가장 기대되는 것은?',
    options: [
      { value: 'food', label: '현지 맛집 & 와인·타파스 투어' },
      { value: 'architecture', label: '가우디 등 웅장한 건축·역사' },
      { value: 'nature', label: '노을, 바다, 골목길 산책 & 사진' },
    ],
  },
  {
    id: 'wakeup',
    question: '아침 기상 & 이동 컨디션은?',
    options: [
      { value: 'early', label: '아침형 인간 (8시 전 출발 OK)' },
      { value: 'normal', label: '보통 (9시쯤 여유롭게 출발)' },
      { value: 'late', label: '저녁형 인간 (늦잠 자고 야경 감상)' },
    ],
  },
];

const SPOTS = [
  {
    id: 'sagrada',
    name: '사그라다 파밀리아',
    country: '스페인 · 바르셀로나',
    tag: '가우디 건축',
    image:
      'https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'alhambra',
    name: '알함브라 궁전',
    country: '스페인 · 그라나다',
    tag: '역사 · 야경',
    image:
      'https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'sevilla',
    name: '세비야 스페인 광장',
    country: '스페인 · 세비야',
    tag: '인생샷 명소',
    image:
      'https://images.unsplash.com/photo-1559564484-e48b3e040ff4?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'guell',
    name: '구엘 공원',
    country: '스페인 · 바르셀로나',
    tag: '아기자기 · 전망',
    image:
      'https://images.unsplash.com/photo-1511527661048-7fe73d85e9a4?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'lisbon',
    name: '리스본 28번 트램 & 알파마',
    country: '포르투갈 · 리스본',
    tag: '감성 골목',
    image:
      'https://images.unsplash.com/photo-1548707309-dcebeab9ea9b?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'porto',
    name: '포르투 도루강 & 동 루이스 다리',
    country: '포르투갈 · 포르투',
    tag: '노을 · 와인',
    image:
      'https://images.unsplash.com/photo-1555881400-74d7acaacd8b?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'pena',
    name: '신트라 페나 성',
    country: '포르투갈 · 신트라',
    tag: '동화 속 궁전',
    image:
      'https://images.unsplash.com/photo-1588668214407-6ea9a6d8c272?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'benagil',
    name: '알가르베 베나길 동굴 해변',
    country: '포르투갈 · 남부',
    tag: '대자연 · 바다',
    image:
      'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
  },
];

// ==========================================
// 3. 메인 앱 컴포넌트
// ==========================================
export default function App() {
  const [step, setStep] = useState('home'); // home | survey | worldcup | done | dashboard
  const [selectedMember, setSelectedMember] = useState(null);
  const [surveyAnswers, setSurveyAnswers] = useState({});
  const [responses, setResponses] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // 이상형 월드컵 상태
  const [roundSpots, setRoundSpots] = useState([]);
  const [nextRoundSpots, setNextRoundSpots] = useState([]);
  const [matchIndex, setMatchIndex] = useState(0);
  const [winner, setWinner] = useState(null);

  // Firebase 실시간 구독 (가족 중 누가 제출하면 즉시 화면 갱신)
  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'family_responses'),
      (snapshot) => {
        const data = {};
        snapshot.forEach((docSnap) => {
          data[docSnap.id] = docSnap.data();
        });
        setResponses(data);
        setLoading(false);
      },
      (error) => {
        console.error('Firebase 연결 오류:', error);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  // 가족 선택 → 설문 시작
  const startForMember = (member) => {
    setSelectedMember(member);
    const existing = responses[member.id];
    setSurveyAnswers(existing?.survey || {});
    setStep('survey');
  };

  // 월드컵 초기화 (8강 시작)
  const startWorldCup = () => {
    const shuffled = [...SPOTS].sort(() => Math.random() - 0.5);
    setRoundSpots(shuffled);
    setNextRoundSpots([]);
    setMatchIndex(0);
    setWinner(null);
    setStep('worldcup');
  };

  // 월드컵 명소 선택
  const handlePickSpot = async (pickedSpot) => {
    const newNext = [...nextRoundSpots, pickedSpot];
    const nextMatchIndex = matchIndex + 2;

    if (nextMatchIndex < roundSpots.length) {
      setNextRoundSpots(newNext);
      setMatchIndex(nextMatchIndex);
    } else if (newNext.length === 1) {
      // 최종 우승!
      setWinner(pickedSpot);
      setSaving(true);
      try {
        await setDoc(doc(db, 'family_responses', selectedMember.id), {
          memberId: selectedMember.id,
          name: selectedMember.name,
          survey: surveyAnswers,
          winnerId: pickedSpot.id,
          winnerName: pickedSpot.name,
          winnerCountry: pickedSpot.country,
          updatedAt: new Date().toISOString(),
        });
        setStep('done');
      } catch (err) {
        alert(
          '저장에 실패했어요! Firestore 보안 규칙이 테스트 모드인지 확인해 주세요.'
        );
        console.error(err);
      } finally {
        setSaving(false);
      }
    } else {
      // 다음 라운드 (8강 -> 4강 -> 결승)
      setRoundSpots(newNext);
      setNextRoundSpots([]);
      setMatchIndex(0);
    }
  };

  // 대시보드 통계 계산
  const winnerRanking = useMemo(() => {
    const counts = {};
    Object.values(responses).forEach((res) => {
      if (res.winnerId) {
        counts[res.winnerId] = (counts[res.winnerId] || 0) + 1;
      }
    });
    return SPOTS.filter((s) => counts[s.id])
      .map((s) => ({ ...s, votes: counts[s.id] }))
      .sort((a, b) => b.votes - a.votes);
  }, [responses]);

  const currentRoundLabel =
    roundSpots.length === 8
      ? '8강'
      : roundSpots.length === 4
      ? '4강 준결승'
      : '대망의 결승전';

  const spotA = roundSpots[matchIndex];
  const spotB = roundSpots[matchIndex + 1];

  const getOptionLabel = (qId, val) => {
    const q = SURVEY_QUESTIONS.find((item) => item.id === qId);
    return q?.options.find((o) => o.value === val)?.label || '미응답';
  };

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        {/* 헤더 */}
        <header style={styles.header}>
          <span style={styles.badge}>🇪🇸 스페인 · 🇵🇹 포르투갈</span>
          <h1 style={styles.title}>우리 가족 여행 취향 월드컵</h1>
          <p style={styles.subtitle}>
            아빠·엄마·동생·나, 모두가 만족하는 완벽한 코스 찾기 🍊
          </p>
        </header>

        {/* 홈 화면: 가족 선택 */}
        {step === 'home' && (
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>누가 참여하시나요?</h2>
            {loading ? (
              <p style={styles.muted}>실시간 데이터를 불러오는 중...</p>
            ) : (
              <div style={styles.grid2}>
                {FAMILY_MEMBERS.map((member) => {
                  const done = Boolean(responses[member.id]);
                  return (
                    <button
                      key={member.id}
                      onClick={() => startForMember(member)}
                      style={{
                        ...styles.memberBtn,
                        backgroundColor: member.bg,
                        borderColor: done ? member.color : '#e2e8f0',
                      }}
                    >
                      <span style={{ fontSize: 32 }}>{member.emoji}</span>
                      <span style={{ fontWeight: 700, fontSize: 16 }}>
                        {member.name}
                      </span>
                      <span
                        style={{
                          ...styles.statusTag,
                          backgroundColor: done ? member.color : '#94a3b8',
                        }}
                      >
                        {done ? '참여 완료 (수정)' : '참여하기'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <button
              onClick={() => setStep('dashboard')}
              style={styles.secondaryBtn}
            >
              📊 가족 전체 결과 실시간 보기 ({Object.keys(responses).length}/4)
            </button>
          </div>
        )}

        {/* 설문 화면 */}
        {step === 'survey' && selectedMember && (
          <div style={styles.card}>
            <div style={styles.topRow}>
              <span style={{ fontWeight: 700, color: selectedMember.color }}>
                {selectedMember.emoji} {selectedMember.name}의 여행 취향
              </span>
              <button onClick={() => setStep('home')} style={styles.linkBtn}>
                처음으로
              </button>
            </div>

            {SURVEY_QUESTIONS.map((q) => (
              <div key={q.id} style={{ marginBottom: 20 }}>
                <p style={styles.questionText}>{q.question}</p>
                <div style={styles.optionList}>
                  {q.options.map((opt) => {
                    const active = surveyAnswers[q.id] === opt.value;
                    return (
                      <button
                        key={opt.value}
                        onClick={() =>
                          setSurveyAnswers((prev) => ({
                            ...prev,
                            [q.id]: opt.value,
                          }))
                        }
                        style={{
                          ...styles.optionBtn,
                          backgroundColor: active ? '#ffedd5' : '#f8fafc',
                          borderColor: active ? '#f97316' : '#e2e8f0',
                          color: active ? '#c2410c' : '#334155',
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <button
              onClick={startWorldCup}
              disabled={
                Object.keys(surveyAnswers).length < SURVEY_QUESTIONS.length
              }
              style={{
                ...styles.primaryBtn,
                opacity:
                  Object.keys(surveyAnswers).length < SURVEY_QUESTIONS.length
                    ? 0.5
                    : 1,
              }}
            >
              다음: 명소 이상형 월드컵 시작 🏆
            </button>
          </div>
        )}

        {/* 이상형 월드컵 화면 */}
        {step === 'worldcup' && spotA && spotB && (
          <div style={styles.card}>
            <div style={styles.topRow}>
              <span style={styles.roundBadge}>{currentRoundLabel}</span>
              <span style={styles.muted}>
                {Math.floor(matchIndex / 2) + 1} / {roundSpots.length / 2} 매치
              </span>
            </div>
            <h2 style={{ ...styles.cardTitle, marginBottom: 16 }}>
              더 가고 싶은 명소를 눌러주세요!
            </h2>

            {saving ? (
              <p style={{ textAlign: 'center', padding: 40 }}>
                결과를 실시간으로 저장 중입니다...
              </p>
            ) : (
              <div style={styles.vsGrid}>
                {[spotA, spotB].map((spot) => (
                  <button
                    key={spot.id}
                    onClick={() => handlePickSpot(spot)}
                    style={styles.spotCard}
                  >
                    <img
                      src={spot.image}
                      alt={spot.name}
                      style={styles.spotImg}
                    />
                    <div style={styles.spotInfo}>
                      <span style={styles.spotTag}>{spot.tag}</span>
                      <div style={styles.spotName}>{spot.name}</div>
                      <div style={styles.spotCountry}>{spot.country}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 완료 화면 */}
        {step === 'done' && winner && selectedMember && (
          <div style={{ ...styles.card, textAlign: 'center' }}>
            <div style={{ fontSize: 40 }}>🎉</div>
            <h2 style={styles.cardTitle}>
              {selectedMember.name}의 1위 명소 저장 완료!
            </h2>
            <div
              style={{ ...styles.spotCard, margin: '16px auto', maxWidth: 320 }}
            >
              <img
                src={winner.image}
                alt={winner.name}
                style={styles.spotImg}
              />
              <div style={styles.spotInfo}>
                <div style={styles.spotName}>{winner.name}</div>
                <div style={styles.spotCountry}>{winner.country}</div>
              </div>
            </div>
            <button
              onClick={() => setStep('dashboard')}
              style={styles.primaryBtn}
            >
              가족 전체 결과 보기 📊
            </button>
            <button onClick={() => setStep('home')} style={styles.secondaryBtn}>
              다른 가족 참여하기
            </button>
          </div>
        )}

        {/* 대시보드 화면 */}
        {step === 'dashboard' && (
          <div style={styles.card}>
            <div style={styles.topRow}>
              <h2 style={{ margin: 0, fontSize: 18 }}>
                📊 우리 가족 실시간 취향 결과
              </h2>
              <button onClick={() => setStep('home')} style={styles.linkBtn}>
                처음으로
              </button>
            </div>

            <h3 style={styles.subHeading}>🏆 가장 많이 뽑힌 명소</h3>
            {winnerRanking.length === 0 ? (
              <p style={styles.muted}>아직 참여한 가족이 없어요!</p>
            ) : (
              winnerRanking.map((spot, idx) => (
                <div key={spot.id} style={styles.rankRow}>
                  <span style={styles.rankNum}>{idx + 1}위</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700 }}>{spot.name}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>
                      {spot.country}
                    </div>
                  </div>
                  <span style={styles.votePill}>{spot.votes}표</span>
                </div>
              ))
            )}

            <h3 style={{ ...styles.subHeading, marginTop: 24 }}>
              👨‍👩‍👧‍👦 가족별 선택 요약
            </h3>
            {FAMILY_MEMBERS.map((member) => {
              const res = responses[member.id];
              return (
                <div
                  key={member.id}
                  style={{
                    ...styles.memberSummary,
                    borderLeft: `4px solid ${member.color}`,
                  }}
                >
                  <div style={styles.topRow}>
                    <strong>
                      {member.emoji} {member.name}
                    </strong>
                    <span style={{ fontSize: 12, color: '#64748b' }}>
                      {res ? `1위: ${res.winnerName}` : '아직 미참여'}
                    </span>
                  </div>
                  {res && (
                    <div style={styles.summaryDetails}>
                      <div>
                        • 일정: {getOptionLabel('pace', res.survey?.pace)}
                      </div>
                      <div>
                        • 관심: {getOptionLabel('focus', res.survey?.focus)}
                      </div>
                      <div>
                        • 기상: {getOptionLabel('wakeup', res.survey?.wakeup)}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// 상큼한 지중해 오렌지 & 스카이 블루 스타일
const styles = {
  page: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #fff7ed 0%, #e0f2fe 100%)',
    padding: '24px 14px',
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    color: '#1e293b',
  },
  container: {
    maxWidth: 540,
    margin: '0 auto',
  },
  header: {
    textAlign: 'center',
    marginBottom: 20,
  },
  badge: {
    display: 'inline-block',
    backgroundColor: '#ffedd5',
    color: '#c2410c',
    fontWeight: 700,
    fontSize: 12,
    padding: '5px 12px',
    borderRadius: 999,
    marginBottom: 8,
  },
  title: {
    margin: '0 0 6px',
    fontSize: 24,
    fontWeight: 800,
    color: '#0f172a',
  },
  subtitle: {
    margin: 0,
    fontSize: 14,
    color: '#475569',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
    boxShadow: '0 10px 30px rgba(15, 23, 42, 0.08)',
  },
  cardTitle: {
    margin: '0 0 16px',
    fontSize: 18,
    fontWeight: 700,
    textAlign: 'center',
  },
  grid2: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 12,
    marginBottom: 16,
  },
  memberBtn: {
    border: '2px solid #e2e8f0',
    borderRadius: 16,
    padding: '18px 10px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 6,
    cursor: 'pointer',
  },
  statusTag: {
    fontSize: 11,
    color: '#ffffff',
    padding: '3px 8px',
    borderRadius: 999,
    fontWeight: 600,
  },
  primaryBtn: {
    width: '100%',
    padding: '14px 16px',
    borderRadius: 14,
    border: 'none',
    background: 'linear-gradient(90deg, #f97316, #fb923c)',
    color: '#fff',
    fontSize: 15,
    fontWeight: 700,
    cursor: 'pointer',
    marginTop: 8,
  },
  secondaryBtn: {
    width: '100%',
    padding: '12px 16px',
    borderRadius: 14,
    border: '1px solid #cbd5e1',
    backgroundColor: '#f8fafc',
    color: '#334155',
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
    marginTop: 8,
  },
  topRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  linkBtn: {
    border: 'none',
    background: 'none',
    color: '#0284c7',
    fontWeight: 600,
    cursor: 'pointer',
    fontSize: 13,
  },
  questionText: {
    fontWeight: 700,
    fontSize: 15,
    margin: '0 0 8px',
  },
  optionList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  optionBtn: {
    textAlign: 'left',
    padding: '12px 14px',
    borderRadius: 12,
    border: '2px solid #e2e8f0',
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
  },
  roundBadge: {
    backgroundColor: '#0284c7',
    color: '#fff',
    padding: '4px 10px',
    borderRadius: 999,
    fontSize: 12,
    fontWeight: 700,
  },
  vsGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 12,
  },
  spotCard: {
    padding: 0,
    border: '2px solid #e2e8f0',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#fff',
    cursor: 'pointer',
    textAlign: 'left',
  },
  spotImg: {
    width: '100%',
    height: 150,
    objectFit: 'cover',
    display: 'block',
  },
  spotInfo: {
    padding: 12,
  },
  spotTag: {
    display: 'inline-block',
    fontSize: 11,
    color: '#ea580c',
    backgroundColor: '#ffedd5',
    padding: '2px 6px',
    borderRadius: 6,
    fontWeight: 700,
    marginBottom: 4,
  },
  spotName: {
    fontWeight: 800,
    fontSize: 14,
    color: '#0f172a',
  },
  spotCountry: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  subHeading: {
    fontSize: 15,
    fontWeight: 700,
    margin: '12px 0 8px',
  },
  rankRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '10px 12px',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    marginBottom: 8,
  },
  rankNum: {
    fontWeight: 800,
    color: '#f97316',
    minWidth: 32,
  },
  votePill: {
    backgroundColor: '#e0f2fe',
    color: '#0369a1',
    padding: '3px 10px',
    borderRadius: 999,
    fontWeight: 700,
    fontSize: 12,
  },
  memberSummary: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  summaryDetails: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 1.6,
  },
  muted: {
    color: '#64748b',
    fontSize: 13,
    textAlign: 'center',
  },
};
