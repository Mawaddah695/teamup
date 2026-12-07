import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { Link as RouterLink, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CalendarDays, Check, ChevronRight, CircleUserRound, Clock3, Home as HomeIcon, Mail, MapPin, MessageSquare, MoreHorizontal, Search, Send, Settings, SlidersHorizontal, Sparkles, Trophy, UsersRound, UserRound, X } from 'lucide-react'
import ranaPortrait from './assets/figma/rana.jpg'
import khalidPortrait from './assets/figma/khalid.jpg'
import omarPortrait from './assets/figma/omar.jpg'
import './App.css'
import './Adaptive/adaptive.css'
import { useAdaptiveForm } from './Adaptive/useAdaptiveForm'
import AdaptiveStatus, { FieldError } from './Adaptive/AdaptiveStatus'
import FrictionPanel from './Adaptive/FrictionPanel'
import { supabase } from './lib/supabase'

const AppState = createContext(null)
const AdaptivePageContext = createContext(null)
const pendingVerificationEmailKey = 'teamup_pending_verification_email'
function rememberPendingVerificationEmail(email) {
  try {
    if (email) window.sessionStorage.setItem(pendingVerificationEmailKey, email)
    else window.sessionStorage.removeItem(pendingVerificationEmailKey)
  } catch {
    // The verification flow remains available in memory when storage is blocked.
  }
}
const emptyRegistrationDraft = { fullName: '', email: '', password: '', university: '' }
const emptyProfile = { id: '', name: 'Student', email: '', university: '', major: '', year: '', skills: [], bio: '' }
const emptyPreferences = { skills: [], interests: [], availability: [], workStyle: '', commitment: '' }
const initialsFor = name => (name || 'Student').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase() || 'S'
function isValidEmail(value) {
  const input = document.createElement('input')
  input.type = 'email'
  input.value = String(value ?? '').trim()
  return input.value.length > 0 && input.validity.valid
}
let nextJoinRequestId = 1
let nextTeamRoleId = 1
const useAppState = () => useContext(AppState)
function Link({to,onClick,...props}) {
  const navigate=useNavigate()
  const isBackLink=typeof props['aria-label']==='string'&&props['aria-label'].toLowerCase().startsWith('back')
  return <RouterLink to={to} {...props} onClick={event=>{
    onClick?.(event)
    if(!isBackLink||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return
    event.preventDefault()
    const historyIndex=window.history.state?.idx??0
    if(historyIndex>0)navigate(-1)
    else navigate(to)
  }}/>
}
const events = [
  { id: 'medathon', slug: 'medathon', name: 'Medathon Hackathon', fullName: 'Medathon Hackathon — Healthcare Innovation Challenge', place: 'Jeddah', dates: 'Nov 15–17', prize: 'SAR 50,000', category: 'Healthcare', minTeamSize: 2, maxTeamSize: 4, description: 'A multi-stage health innovation hackathon that brings together interdisciplinary teams to develop innovative, technology-driven solutions for real-world health challenges—spanning digital health, artificial intelligence, medical devices, and medical technologies.' },
  { id: 'smart-hajj', slug: 'smart-hajj', name: 'Smart Hajj AI Challenge', fullName: 'Smart Hajj AI Challenge', place: 'Riyadh', dates: 'Dec 02–04', prize: 'Support for ideas', category: 'Artificial Intelligence', minTeamSize: 2, maxTeamSize: 5, description: 'An intensive, multi-stage AI hackathon uniting developers, data scientists, and domain experts to improve the Hajj experience.' },
  { id: 'green-future', slug: 'green-future', name: 'Green Future Innovation Sprint', fullName: 'Green Future Innovation Sprint', place: 'Jeddah', dates: 'Dec 12–14', prize: 'SAR 20,000', category: 'Sustainability', minTeamSize: 3, maxTeamSize: 6, description: 'Build thoughtful technology for a more sustainable future with local mentors and innovators.' },
]
const skillOptions = ['Frontend Development', 'Backend Development', 'UI/UX Design', 'Python', 'Java', 'JavaScript', 'React', 'Data Analysis', 'Machine Learning', 'AI/ML', 'Database Management', 'Cybersecurity', 'Cloud Computing', 'Mobile App Development', 'Project Management', 'Business Development', 'Marketing', 'Presentation Skills', 'AI/ML', 'UI/UX', 'Data Analysis', 'Web Development', 'Data Science', 'Graphic Design']
const uniqueSkills = values => [...new Map(values.map(value => [String(value).trim().toLocaleLowerCase(), String(value).trim()]).filter(([key]) => key)).values()]
const students = [
  { slug: 'rana-saleh', name: 'Rana Saleh', title: 'UI/UX Designer', major: 'AI Student, 4th year', match: 92, reason: "Matches your team's needs", skills: ['UI/UX', 'Design', '+2'], availability: ['Weekends', 'Flexible'], image: ranaPortrait, bio: 'I design thoughtful digital experiences and use AI to solve real healthcare challenges.', role: 'UI/UX Designer' },
  { slug: 'khalid-aziz', name: 'Khalid Aziz', title: 'AI/ML Developer', major: 'AI Student, 4th year', match: 88, reason: 'Medical AI experience', skills: ['Python', 'AI/ML', '+1'], availability: ['Weekdays', 'Flexible'], image: khalidPortrait, bio: 'I enjoy applying machine learning to practical health and community challenges.', role: 'AI/ML Developer' },
  { slug: 'noura-hassan', name: 'Noura Hassan', title: 'Data Scientist', major: 'Data Science student', match: 85, reason: 'Strong healthcare data skills', skills: ['Data Science', 'Python', '+2'], availability: ['Weekends'], image: null, bio: 'I use data to make complex problems easier to understand and solve.', role: 'Data Scientist' },
]
const initialTeams = [
  { slug: 'healthpulse-ai', competitionId: 'medathon', name: 'HealthPulse AI', hackathon: 'Medathon Hackathon', match: 92, missing: 'Data Science', members: 3, maxMembers: 4, idea: 'An AI-powered health companion that helps patients track symptoms and spot early warning signs, making everyday care more proactive.', skills: ['UI/UX', 'AI/ML', 'Healthcare'], availability: ['Weekends', 'Flexible'], roles: ['Data Analyst'], status: 'recruiting' },
  { slug: 'medai', competitionId: 'medathon', name: 'MedAI', hackathon: 'Medathon Hackathon', match: 87, missing: 'Python', members: 3, maxMembers: 4, idea: 'Develop an app that helps patients understand symptoms and find the right care.', skills: ['AI/ML', 'UI/UX', 'Data Analysis'], availability: ['Weekdays', 'Weekends'], roles: ['Mobile App Developer'], status: 'current' },
  { slug: 'carebot', competitionId: null, name: 'CareBot', hackathon: 'Teach Hackathon', match: 87, missing: 'Frontend Dev', members: 2, maxMembers: 4, idea: 'A friendly digital guide to help people access reliable care information.', skills: ['Healthcare', 'Research'], availability: ['Weekdays', 'Flexible'], roles: ['Frontend Developer'], status: 'recruiting' },
  { slug: 'ai-x', competitionId: 'medathon', name: 'AI_X', hackathon: 'Medathon Hackathon', match: 92, missing: 'UI/UX', members: 2, maxMembers: 4, idea: 'Use machine learning to help health teams identify emerging risks.', skills: ['Python', 'Data Science'], availability: ['Weekends'], roles: ['UI/UX Designer'], status: 'recruiting' },
  { slug: 'medical-ai', competitionId: 'medathon', name: 'Medical AI', hackathon: 'Medathon Hackathon', match: 87, missing: 'Python', members: 3, maxMembers: 4, idea: 'Explore practical AI support for patient care teams.', skills: ['AI/ML', 'Healthcare'], availability: ['Weekdays', 'Flexible'], roles: ['Python Developer'], status: 'recruiting' },
]
const initialJoinRequests = [
  { id: 'join-medai-sara-omar', teamId: 'medai', studentId: 'sara-omar', studentName: 'Sara Omar', role: 'Mobile App Developer', bio: 'Cross-platform mobile developer passionate about turning ideas into smooth, user-friendly iOS and Android prototypes during hackathons. Experienced in building responsive interfaces and integrating APIs quickly.', skills: ['Flutter', 'Dart', '+2'], status: 'Pending' },
  { id: 'join-medai-ahmed-khalid', teamId: 'medai', studentId: 'ahmed-khalid', studentName: 'Ahmed Khalid', role: 'Mobile App Developer', bio: 'CS student specializing in mobile app development with a focus on clean architecture, fast performance, and intuitive user experiences. Eager to collaborate on impactful tech solutions.', skills: ['Swift', 'REST APIs', '+1'], status: 'Pending' },
]
const teamToDraft = team => ({name:team.name??'',idea:team.idea??'',skills:uniqueSkills(team.skills??[]),roles:[...(team.roles??[])],availability:[...(team.availability??[])],competitionId:team.competitionId??null})
const initialMessages = [
  { id: 'rana', name: 'Rana Saleh', type: 'individual', preview: 'Can you share the project brief?', time: '2:45 PM', unread: true, image: ranaPortrait },
  { id: 'medai', name: 'MedAI Team', type: 'team', preview: 'Let’s meet after the workshop.', time: 'Yesterday' },
]
const initialChat = {
  rana: [
    { from: 'them', text: 'I have a few ideas for the team’s user flow.', time: '10:32 AM' },
    { from: 'me', text: 'I’ll share a first draft tonight.', time: '10:35 AM' },
    { from: 'them', text: 'That would be great. Thanks!', time: '10:36 AM' },
    { from: 'me', text: 'Looking forward to it.', time: '10:38 AM' },
  ],
  medai: [
    { from: 'them', text: 'Hi, I’m interested in joining MedAI.', time: '9:41 AM' },
    { from: 'me', text: 'Great! I’ll share the project details here.', time: '9:42 AM' },
  ],
}

const emptyFilterSelection = () => ({competition:[],skills:[],availability:[]})
function filterGroupsFor(type) {
  if(type==='competition')return [['competition','Competition',['Healthcare','Artificial Intelligence','Entrepreneurship']],['skills','Skills',uniqueSkills(skillOptions)]]
  return [['skills','Skills',uniqueSkills(skillOptions)],['availability','Availability',['Weekdays','Weekends','Flexible']]]
}
function itemMatchesFilter(item,group,option) {
  if(group==='competition')return String(item.category??'').toLowerCase()===option.toLowerCase()
  if(group==='availability')return (item.availability??[]).includes(option)
  const text=[item.name,item.fullName,item.title,item.category,item.description,item.idea,item.hackathon,item.missing,...(item.skills??[])].filter(Boolean).join(' ').toLowerCase()
  if(option==='AI/ML')return /ai\/ml|artificial intelligence|machine learning|\bai\b/.test(text)
  return text.includes(option.toLowerCase())
}
function filterItems(items,type,selection) {
  return items.filter(item=>filterGroupsFor(type).every(([group])=>{
    const chosen=selection[group]??[]
    return chosen.length===0||chosen.some(option=>itemMatchesFilter(item,group,option))
  }))
}
function hasActiveFilters(selection) { return Object.values(selection).some(values=>values.length>0) }
function noResultsMessage(label,query,selection) {
  const term=query.trim()
  if(term&&hasActiveFilters(selection))return `No ${label} match “${term}” and the selected filters.`
  if(term)return `No ${label} match “${term}”. Try another search.`
  if(hasActiveFilters(selection))return `No ${label} match the selected filters.`
  return `No ${label} found.`
}
function useFilterState() {
  const [isOpen,setIsOpen]=useState(false)
  const [draft,setDraft]=useState(emptyFilterSelection)
  const [applied,setApplied]=useState(emptyFilterSelection)
  const apply=()=>{setApplied(draft);setIsOpen(false)}
  const update=(group,option)=>setDraft(current=>({...current,[group]:current[group].includes(option)?current[group].filter(item=>item!==option):[...current[group],option]}))
  return {isOpen,setIsOpen,draft,applied,apply,update}
}

function Brand({ small = false }) { return <Link to="/home" className={`brand ${small ? 'brand-small' : ''}`} aria-label="TeamUP home"><span className="brand-mark"><UsersRound size={small ? 34 : 48} strokeWidth={2.8}/><Sparkles className="brand-sparkle" size={14}/></span><span>Team<span>UP</span></span></Link> }
function BottomNav() { const {pathname}=useLocation();const profilePaths=['/profile','/my-teams','/invitations','/join-requests/review','/team-management','/edit-profile','/account-settings','/invitation-accepted','/invitation-rejected','/join-request-accepted','/join-request-rejected'];const items=[{to:'/home',label:'Home',Icon:HomeIcon,active:pathname==='/home'},{to:'/hackathons',label:'Hackathons',Icon:Trophy,active:pathname==='/hackathons'||pathname.startsWith('/competitions/')||pathname==='/available-teams'||pathname==='/create-team'||pathname==='/team-setup'},{to:'/find-teammates',label:'Teammates',Icon:UsersRound,active:pathname.startsWith('/find-teams')||pathname.startsWith('/find-teammates')||pathname.startsWith('/teams/')||pathname.startsWith('/students/')},{to:'/profile',label:'Profile',Icon:UserRound,active:profilePaths.includes(pathname)}];return <nav className="bottom-nav" aria-label="Main navigation">{items.map(({to,label,Icon,active})=><NavLink key={to} to={to} className={`nav-item ${active?'active':''}`}><Icon aria-hidden="true"/><span>{label}</span></NavLink>)}</nav> }
function AppHeader({ backTo, backLabel='Back', chat=true }) { return <header className="app-header">{backTo&&<Link className="header-back" to={backTo} aria-label={backLabel}><ArrowLeft size={21}/></Link>}<Brand small/>{chat&&<Link className="icon-button chat-button" to="/messages" aria-label="Messages"><MessageSquare size={22}/></Link>}</header> }
function AdaptivePageShell({ children }) {
  const { pathname } = useLocation()
  const ad = useAdaptiveForm(`app:${pathname}`, { idle: true })
  return <AdaptivePageContext.Provider value={ad}><div onInvalidCapture={event => {
    const field = event.target
    if (field?.willValidate) ad.recordError(field.name || field.getAttribute('aria-label') || field.type || 'field', field.validationMessage)
  }}>{children}</div></AdaptivePageContext.Provider>
}
function PageFrame(props) {
  if (props.adaptive === false) return <PageFrameInner {...props} />
  return <AdaptivePageShell><PageFrameInner {...props} /></AdaptivePageShell>
}
function PageFrameInner({
  children,
  activeNav = true,
  showHeader = true,
  adaptive = true,
  backTo,
  backLabel
}) {
  const ad = useContext(AdaptivePageContext)
  return (
    <div className={`app-shell ${ad?.simplified ? 'adaptive-simplified' : ''}`}>
      {showHeader && (
        <AppHeader backTo={backTo} backLabel={backLabel}/>
      )}
      {children}
      {adaptive && ad && <div className="page-adaptive-status"><AdaptiveStatus {...ad.status} />{ad.simplified && <button type="button" className="adaptive-show-optional" onClick={ad.showOptionalFields}>Show full page details</button>}</div>}
      <FrictionPanel/>
      {activeNav && <BottomNav/>}
    </div>
  )
}
function SearchBar({placeholder='Search...', value, onChange, onSubmit, onFilter}) { return <form className="search-bar" role="search" onSubmit={onSubmit??(e=>e.preventDefault())}><Search size={20} aria-hidden="true"/><input aria-label={placeholder} placeholder={placeholder} value={value} onChange={onChange}/>{onFilter&&<button type="button" className="filter-button" onClick={onFilter} aria-label="Filter results"><SlidersHorizontal size={19}/></button>}{onSubmit&&<button type="submit" className="search-submit" aria-label="Submit search"><ArrowRight size={18}/></button>}</form> }
function MatchBadge({value}) { return <span className="match-badge">{value}% Match</span> }
function PersonAvatar({name,image,className='avatar-photo'}) { return image?<img className={className} src={image} alt=""/>:<span className={`profile-avatar avatar-initials ${className}`} aria-label={`${name} initials`}>{initialsFor(name)}</span> }
function EventCard({event,featured=false}) { const to=`/competitions/${event.slug}`;return <article className={`event-card ${featured?'featured-event':''}`}>{featured?<><div className="event-feature-top"><div className="date-tile"><span>NOV</span><strong>15</strong></div><div className="feature-copy"><h3>{event.name}</h3><p>{event.dates}</p><strong className="reward-text">Prize: {event.prize}</strong></div></div><div className="feature-footer"><span>Find your next big challenge</span><Link to={to}>Explore <ArrowRight size={15}/></Link></div></>:<><h3>{event.fullName}</h3><p className="event-description">{event.description}</p><div className="event-meta"><span>{event.place}<br/>{event.dates}</span><span className="reward-pill">{event.prize}</span></div><Link className="text-link" to={to}>View Hackathon <ArrowRight size={15}/></Link></>}</article> }
function StudentCard({student}) { return <article className="student-card"><div className="student-top"><PersonAvatar name={student.name} image={student.image}/><div className="student-identity"><h3>{student.name}</h3><p>{student.title}</p></div><MatchBadge value={student.match}/></div><p className="student-reason">{student.reason}</p><div className="skill-list">{student.skills.map(skill=><span key={skill}>{skill}</span>)}</div><Link className="student-link" to={`/students/${student.slug}`}>View profile <ArrowRight size={18}/></Link></article> }
function TeamCard({team, action='View team'}) { return <article className="student-card team-card"><div className="team-card-top"><div><h3>{team.name}</h3><p>{team.hackathon}</p></div><MatchBadge value={team.match}/></div><p className="team-missing"><Sparkles size={16}/> Missing skill: {team.missing}</p><div className="team-card-meta"><span><UsersRound size={16}/> {team.members}/{team.maxMembers} Members · {Math.max(0,team.maxMembers-team.members)} spots</span><Link to={`/teams/${team.slug}`}>{action} <ArrowRight size={17}/></Link></div><div className="member-meter" aria-label={`${team.members} of ${team.maxMembers} members`}>{Array.from({length:team.maxMembers},(_,i)=><i key={i} className={i<team.members?'filled':''}/>)}</div></article> }
function SectionHeading({children,to,action='View All'}) { return <div className="section-heading"><h2>{children}</h2><Link to={to}>{action}</Link></div> }

function App() {
  const location = useLocation()
  const [authState, setAuthState] = useState({ loading: true, user: null, hasPreferences: false })
  const [registrationDraft, setRegistrationDraft] = useState(emptyRegistrationDraft)
  const [verificationEmail, setVerificationEmail] = useState(() => {
    try {
      return window.sessionStorage.getItem(pendingVerificationEmailKey) || ''
    } catch {
      return ''
    }
  })
  const [profile,setProfile]=useState({ ...emptyProfile })
  const [preferences,setPreferences]=useState({ ...emptyPreferences })

  useEffect(() => {
    let active = true
    let latestRead = 0
    const pendingAuthChecks = new Set()
    const readUserState = async (user) => {
      const readId = ++latestRead
      if (!user) {
        if (active && readId === latestRead) {
          setProfile({ ...emptyProfile })
          setPreferences({ ...emptyPreferences })
          setAuthState({ loading: false, user: null, hasPreferences: false })
        }
        return
      }
      let currentUser = null
      try {
        const { data: authData, error: authError } = await supabase.auth.getUser()
        if (authError) throw authError
        currentUser = authData.user
        if (!currentUser) {
          if (active && readId === latestRead) {
            setProfile({ ...emptyProfile })
            setPreferences({ ...emptyPreferences })
            setAuthState({ loading: false, user: null, hasPreferences: false })
          }
          return
        }
        if (currentUser.id !== user.id) return

        const { data, error } = await supabase.from('profiles')
          .select('id, full_name, university, bio, skills, interests, availability, work_style, commitment_level')
          .eq('id', currentUser.id).maybeSingle()
        if (error) throw error
        const hasPreferences = Boolean(data?.skills?.length && data?.interests?.length && data?.availability?.length && data?.work_style && data?.commitment_level)
        if (active && readId === latestRead) {
          setProfile({
            ...emptyProfile,
            id: currentUser.id,
            name: data?.full_name?.trim() || 'Student',
            email: currentUser.email || '',
            university: data?.university || '',
            skills: Array.isArray(data?.skills) ? data.skills : [],
            bio: data?.bio || ''
          })
          setPreferences({
            skills: Array.isArray(data?.skills) ? data.skills : [],
            interests: Array.isArray(data?.interests) ? data.interests : [],
            availability: Array.isArray(data?.availability) ? data.availability : [],
            workStyle: data?.work_style || '',
            commitment: data?.commitment_level || ''
          })
          setAuthState({ loading: false, user: currentUser, hasPreferences })
        }
      } catch (error) {
        console.error('Could not check onboarding status:', error)
        if (active && readId === latestRead) {
          setProfile({ ...emptyProfile, id: currentUser?.id || '', email: currentUser?.email || '' })
          setPreferences({ ...emptyPreferences })
          setAuthState({ loading: false, user: currentUser || user, hasPreferences: false })
        }
      }
    }

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) console.error('Could not restore session:', error)
      return readUserState(data?.session?.user ?? null)
    }).catch(error => {
      console.error('Could not restore session:', error)
      if (active) {
        setProfile({ ...emptyProfile })
        setPreferences({ ...emptyPreferences })
        setAuthState({ loading: false, user: null, hasPreferences: false })
      }
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const timeoutId = window.setTimeout(() => {
        pendingAuthChecks.delete(timeoutId)
        void readUserState(session?.user ?? null)
      }, 0)
      pendingAuthChecks.add(timeoutId)
    })
    return () => {
      active = false
      subscription.unsubscribe()
      pendingAuthChecks.forEach(timeoutId => window.clearTimeout(timeoutId))
      pendingAuthChecks.clear()
    }
  }, [])

  const [teamDraft,setTeamDraft]=useState({name:'',idea:'',skills:['AI/ML','UI/UX','Data Analysis'],roles:['Data Analyst','Mobile App Developer'],competitionId:'medathon'})
  const [teams,setTeams]=useState(initialTeams)
  const [messages]=useState(initialMessages)
  const [sentInvites,setSentInvites]=useState([{student:'Rana Saleh',team:'MedAI',status:'Accepted'},{student:'Khalid Aziz',team:'MedAI',status:'Accepted'},{student:'Lama Noor',team:'MedAI',status:'Pending'}])
  const [receivedInvites,setReceivedInvites]=useState([{team:'CareBot',teamSlug:'carebot',category:'Teach Hackathon',match:87,missing:'Frontend Dev or Python',members:2,status:'Pending'}])
  const [joinRequests,setJoinRequests]=useState(initialJoinRequests)
  const [chatMessages,setChatMessages]=useState(initialChat)
  const value=useMemo(()=>({teamDraft,setTeamDraft,teams,setTeams,profile,setProfile,preferences,setPreferences,messages,sentInvites,setSentInvites,receivedInvites,setReceivedInvites,joinRequests,setJoinRequests,chatMessages,setChatMessages,authState,setAuthState,registrationDraft,setRegistrationDraft,verificationEmail,setVerificationEmail}),[teamDraft,teams,profile,preferences,messages,sentInvites,receivedInvites,joinRequests,chatMessages,authState,setAuthState,registrationDraft,verificationEmail])
  const openPaths = ['/','/login','/complete-profile']
  const isOpenPath = openPaths.includes(location.pathname)
  const canContinueSignup = location.pathname === '/set-preferences' && Boolean(
    registrationDraft.fullName.trim() &&
    registrationDraft.email.trim() &&
    registrationDraft.password &&
    registrationDraft.university.trim()
  )
  const canContinueVerification = location.pathname === '/verify-email' && Boolean(verificationEmail)
  const emailIsUnverified = Boolean(authState.user && !(authState.user.email_confirmed_at || authState.user.confirmed_at))
  if (authState.loading && (!isOpenPath || location.pathname === '/complete-profile') && !canContinueSignup && !canContinueVerification) return <main className="login-page" aria-live="polite">Checking your account…</main>
  if (!authState.loading && !authState.user && !isOpenPath && !canContinueSignup && !canContinueVerification) return <Navigate to={location.pathname === '/set-preferences' ? '/complete-profile' : '/login'} replace state={{ from: location.pathname }} />
  if (!authState.loading && emailIsUnverified && !isOpenPath && !canContinueVerification) return <Navigate to={verificationEmail ? '/verify-email' : '/login'} replace />
  if (!authState.loading && authState.user && !emailIsUnverified && !authState.hasPreferences && !canContinueSignup && location.pathname !== '/verify-email') return <Navigate to="/complete-profile" replace />
  if (!authState.loading && authState.user && !emailIsUnverified && authState.hasPreferences && ['/set-preferences','/complete-profile','/','/login'].includes(location.pathname)) return <Navigate to="/home" replace />

  return <AppState.Provider value={value}><Routes>
    <Route path="/" element={<Login/>}/><Route path="/login" element={<Login/>}/><Route path="/verify-email" element={<VerifyEmail/>}/><Route path="/home" element={<Home/>}/><Route path="/hackathons" element={<Hackathons/>}/>
    <Route path="/find-teams" element={<FindTeams/>}/><Route path="/find-teammates" element={<FindTeammates/>}/><Route path="/students/:slug" element={<StudentProfile/>}/><Route path="/find-teams-ai" element={<NavigateLegacy/>}/>
    <Route path="/complete-profile" element={<CompleteProfile/>}/><Route path="/set-preferences" element={<SetPreferences/>}/><Route path="/search" element={<SearchResults/>}/><Route path="/search/hackathons" element={<SearchCategory type="hackathons"/>}/><Route path="/search/teams" element={<SearchCategory type="teams"/>}/><Route path="/search/students" element={<SearchCategory type="students"/>}/>
    <Route path="/competitions/:slug" element={<CompetitionDetails/>}/><Route path="/available-teams" element={<AvailableTeams/>}/><Route path="/create-team" element={<CreateTeam/>}/><Route path="/team-setup" element={<TeamSetup/>}/>
    <Route path="/teams/:slug" element={<TeamDetails/>}/><Route path="/select-team" element={<SelectTeam/>}/><Route path="/confirm-invitation" element={<ConfirmInvitation/>}/><Route path="/feedback/invitation" element={<InvitationFeedback/>}/><Route path="/feedback/join" element={<JoinRequestFeedback/>}/>
    <Route path="/profile" element={<UserProfile/>}/><Route path="/my-teams" element={<MyTeams/>}/><Route path="/invitations" element={<Invitations/>}/><Route path="/join-requests/review" element={<ReviewJoinRequest/>}/><Route path="/join-request-accepted" element={<RequestOutcome accepted/>}/><Route path="/join-request-rejected" element={<RequestOutcome/>}/><Route path="/invitation-accepted" element={<InvitationOutcome accepted/>}/><Route path="/invitation-rejected" element={<InvitationOutcome/>}/>
    <Route path="/team-management" element={<TeamManagement/>}/><Route path="/messages" element={<Messages/>}/><Route path="/messages/:id" element={<Chat/>}/><Route path="/edit-profile" element={<EditProfile/>}/><Route path="/account-settings" element={<AccountSettings/>}/><Route path="*" element={<Login/>}/>
    </Routes></AppState.Provider>
}

function NavigateLegacy(){return <Navigate to="/find-teams" replace/>}

function Login() {
  const { setAuthState, setProfile, setPreferences, setRegistrationDraft, setVerificationEmail } = useAppState()
  const nav = useNavigate()
  const location = useLocation()
  const ad = useAdaptiveForm('login')
  const [authError, setAuthError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async (e) => {
    e.preventDefault()
    setAuthError('')

    const f = e.currentTarget

    const ok = ad.validate(f, [
      {
        name: 'email',
        message: 'Enter a valid email address.',
        test: isValidEmail
      },
      {
        name: 'password',
        message: 'Enter your password.',
        test: v => v.length > 0
      }
    ])

    if (!ok) return

    setLoading(true)

    try {
      const email = f.elements.email.value.trim()
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: f.elements.password.value
      })

      if (error) throw error

      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('id, full_name, university, bio, skills, interests, availability, work_style, commitment_level')
        .eq('id', data.user.id)
        .maybeSingle()

      if (profileError) throw profileError
      if (!profileData) throw new Error('Your profile record is missing. Please check that the Supabase signup trigger created it.')

      setProfile(current => ({
        ...current,
        id: data.user.id,
        name: profileData.full_name?.trim() || 'Student',
        email: data.user.email || current.email,
        university: profileData.university || '',
        bio: profileData.bio || '',
        skills: Array.isArray(profileData.skills) ? profileData.skills : []
      }))

      const hasPreferences =
        profileData &&
        profileData.skills?.length > 0 &&
        profileData.interests?.length > 0 &&
        profileData.availability?.length > 0 &&
        profileData.work_style &&
        profileData.commitment_level

      setAuthState({ loading: false, user: data.user, hasPreferences: Boolean(hasPreferences) })
      setPreferences({
        skills: Array.isArray(profileData.skills) ? profileData.skills : [],
        interests: Array.isArray(profileData.interests) ? profileData.interests : [],
        availability: Array.isArray(profileData.availability) ? profileData.availability : [],
        workStyle: profileData.work_style || '',
        commitment: profileData.commitment_level || ''
      })
      setRegistrationDraft(emptyRegistrationDraft)
      setVerificationEmail('')
      rememberPendingVerificationEmail('')

      nav(hasPreferences ? '/home' : '/set-preferences')

    } catch (error) {
      ad.recordError('login', 'Authentication failed')
      if (/email not confirmed|email.*confirm/i.test(error.message || '')) {
        const email = f.elements.email.value.trim()
        setVerificationEmail(email)
        rememberPendingVerificationEmail(email)
        nav('/verify-email')
        return
      }
      setAuthError(error.message || 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <div className="login-content">
        <Brand />
        <h1>Welcome to TeamUP</h1>
        <p className="login-subtitle">
          Smart teammate matching for your next hackathon
        </p>
        {location.state?.verificationSuccess && <p className="verification-success" role="status">Your email is verified. You can now log in.</p>}
        <span className="login-switch-label">Login / Sign Up</span>

        <form
          className="login-form"
          noValidate
          onSubmit={handleLogin}
        >
          <label>
            Email
            <input
              name="email"
              type="email"
              placeholder="Enter your email"
              autoComplete="email"
              required
              onChange={event => {
                setAuthError('')
                if (isValidEmail(event.target.value)) ad.clearFieldError('email')
              }}
              {...ad.fieldProps('email')}
              {...ad.hesitationProps('email')}
            />
          </label>
          <FieldError id="email" message={ad.fieldErrors.email} />

          <label>
            Password
            <input
              name="password"
              type="password"
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              {...ad.fieldProps('password')}
              {...ad.hesitationProps('password')}
              onChange={event => {
                setAuthError('')
                if (event.target.value.length > 0) ad.clearFieldError('password')
              }}
            />
          </label>
          <FieldError id="password" message={ad.fieldErrors.password} />

          <button
            className="forgot-button"
            type="button"
            onClick={() => {}}
          >
            Forgot Password?
          </button>

          {ad.summary && (
            <p className="form-error" role="alert">{ad.summary}</p>
          )}

          {authError && (
            <p className="form-error" role="alert">{authError}</p>
          )}

          <AdaptiveStatus {...ad.status} />

          <button
            className="button button-navy login-submit"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        <p className="signup-prompt">
          Don’t have an account? <Link to="/complete-profile">Sign Up</Link>
        </p>

        <FrictionPanel />
      </div>
    </main>
  )
}
function Home(){const [query,setQuery]=useState('');const nav=useNavigate();const {teams,profile}=useAppState();const featuredTeam=teams.find(team=>team.slug==='healthpulse-ai')??initialTeams[0];const firstName=profile.name?.trim().split(/\s+/)[0]||'Student';return <PageFrame><main className="page-content home-content"><h1>Hi, {firstName}!</h1><p className="page-subtitle">Find your challenge. Build your team.</p><SearchBar placeholder="Search hackathons or teammates..." value={query} onChange={e=>setQuery(e.target.value)} onSubmit={e=>{e.preventDefault();nav(`/search?q=${encodeURIComponent(query.trim())}`)}}/><section className="content-section"><SectionHeading to="/hackathons">Featured Hackathons</SectionHeading><EventCard event={events[0]} featured/></section><section className="content-section teammate-section"><SectionHeading to="/find-teams">Explore Teammates</SectionHeading><TeamCard team={featuredTeam}/></section></main></PageFrame>}
function Hackathons(){
  const [query,setQuery]=useState('')
  const filters=useFilterState()
  const matchingEvents=events.filter(event=>`${event.name} ${event.fullName} ${event.category} ${event.place}`.toLowerCase().includes(query.toLowerCase()))
  const shown=filterItems(matchingEvents,'competition',filters.applied)
  return <PageFrame><main className="page-content listing-content"><h1>Hackathons</h1><SearchBar placeholder="Search competitions..." value={query} onChange={e=>setQuery(e.target.value)} onFilter={()=>filters.setIsOpen(true)}/>{filters.isOpen&&<FilterPanel type="competition" selected={filters.draft} onToggle={filters.update} onApply={filters.apply} onClose={()=>filters.setIsOpen(false)}/>}<div className="event-list">{shown.map(event=><EventCard key={event.slug} event={event}/>)}</div>{!shown.length&&<p className="empty-state" role="status">{noResultsMessage('hackathons',query,filters.applied)}</p>}</main></PageFrame>
}
function FindTeams(){
  const [query,setQuery]=useState('')
  const [mode,setMode]=useState('Recommended (AI)')
  const filters=useFilterState()
  const {teams}=useAppState()
  const teamSource=mode==='Search'?teams:teams.filter(team=>['healthpulse-ai','carebot'].includes(team.slug))
  const matchingTeams=teamSource.filter(team=>`${team.name} ${team.hackathon} ${team.missing} ${team.skills.join(' ')}`.toLowerCase().includes(query.toLowerCase()))
  const shown=filterItems(matchingTeams,'team',filters.applied)
  return <PageFrame><main className="page-content teammate-content"><h1>Teammates</h1><nav className="segmented-control" aria-label="Teammate type"><Link to="/find-teammates">Find Members</Link><Link className="selected" aria-current="page" to="/find-teams">Find Teams</Link></nav><div className="teammate-tabs"><button className={mode==='Recommended (AI)'?'active':''} onClick={()=>setMode('Recommended (AI)')}>Recommended (AI)</button><button className={mode==='Search'?'active':''} onClick={()=>setMode('Search')}>Search</button><button className="icon-button" aria-label="Filter teams" onClick={()=>{setMode('Search');filters.setIsOpen(true)}}><SlidersHorizontal size={20}/></button></div>{mode==='Search'&&<SearchBar placeholder="Search teams..." value={query} onChange={e=>setQuery(e.target.value)}/ >}{filters.isOpen&&<FilterPanel type="team" selected={filters.draft} onToggle={filters.update} onApply={filters.apply} onClose={()=>filters.setIsOpen(false)}/>}<section className="student-list" aria-label="Recommended teams">{shown.map(team=><TeamCard key={team.slug} team={team}/>)}</section>{!shown.length&&<p className="empty-state" role="status">{noResultsMessage('teams',query,filters.applied)}</p>}</main></PageFrame>
}
function FindTeammates(){
  const [query,setQuery]=useState('')
  const [mode,setMode]=useState('Recommended (AI)')
  const filters=useFilterState()
  const matchingStudents=students.filter(student=>`${student.name} ${student.title} ${student.skills.join(' ')}`.toLowerCase().includes(query.toLowerCase()))
  const shown=filterItems(matchingStudents,'student',filters.applied)
  const visibleStudents=mode==='Search'?shown:shown.slice(0,2)
  return <PageFrame><main className="page-content teammate-content"><h1>Teammates</h1><nav className="segmented-control" aria-label="Teammate type"><Link className="selected" aria-current="page" to="/find-teammates">Find Members</Link><Link to="/find-teams">Find Teams</Link></nav><div className="teammate-tabs"><button className={mode==='Recommended (AI)'?'active':''} onClick={()=>setMode('Recommended (AI)')}>Recommended (AI)</button><button className={mode==='Search'?'active':''} onClick={()=>setMode('Search')}>Search</button><button className="icon-button" aria-label="Filter teammates" onClick={()=>filters.setIsOpen(true)}><SlidersHorizontal size={20}/></button></div>{mode==='Search'&&<SearchBar placeholder="Search students or skills..." value={query} onChange={e=>setQuery(e.target.value)}/ >}{filters.isOpen&&<FilterPanel type="student" selected={filters.draft} onToggle={filters.update} onApply={filters.apply} onClose={()=>filters.setIsOpen(false)}/>}<section className="student-list" aria-label="Recommended teammates">{visibleStudents.map(student=><StudentCard key={student.slug} student={student}/>)}</section>{!visibleStudents.length&&<p className="empty-state" role="status">{noResultsMessage('recommendations',query,filters.applied)}</p>}</main></PageFrame>
}
function StudentProfile(){const {slug}=useParams();const student=students.find(item=>item.slug===slug);if(!student)return <PageFrame><main className="page-content destination-content"><h1 className="page-title-with-back"><Link to="/find-teammates" aria-label="Back to teammates"><ArrowLeft/></Link> Student Profile</h1><p className="empty-state" role="status">This student profile could not be found.</p><Link className="button button-blue detail-action" to="/find-teammates">Browse Teammates</Link></main></PageFrame>;return <PageFrame><main className="page-content destination-content student-profile-page"><h1 className="page-title-with-back"><Link to="/find-teammates" aria-label="Back to teammates"><ArrowLeft/></Link> Student profile</h1><div className="student-profile-hero"><PersonAvatar name={student.name} image={student.image}/><h2>{student.name}</h2><p>{student.major}</p><MatchBadge value={student.match}/></div><section className="match-explanation"><h2>Profile details</h2><p><Check/> Role: {student.role}</p><p><Check/> Skills: {student.skills.filter(skill=>!skill.startsWith('+')).join(' · ')}</p><p><Check/> Availability: {student.availability.join(' · ')}</p></section><section className="detail-section"><h2>Skills &amp; Bio</h2><div className="skill-list">{student.skills.map(skill=><span key={skill}>{skill}</span>)}</div><p className="bio-copy">{student.bio}</p></section><Link className="button button-blue detail-action" to={`/select-team?student=${student.slug}`}>Send Invitation <ArrowRight size={18}/></Link></main></PageFrame>}
function SearchResults() {
  const [params] = useSearchParams()
  const [query, setQuery] = useState(params.get('q') ?? '')
  const nav = useNavigate()
  const { teams } = useAppState()
  const term = query.trim().toLowerCase()
  const matchingEvents = events.filter(event => `${event.name} ${event.fullName} ${event.category} ${event.place}`.toLowerCase().includes(term))
  const matchingTeams = teams.filter(team => `${team.name} ${team.hackathon} ${team.missing} ${team.skills.join(' ')}`.toLowerCase().includes(term))
  const matchingStudents = students.filter(student => `${student.name} ${student.title} ${student.skills.join(' ')}`.toLowerCase().includes(term))
  const hasResults = term && (matchingEvents.length + matchingTeams.length + matchingStudents.length) > 0

  return (
    <PageFrame>
      <main className="page-content destination-content">
        <h1 className="page-title-with-back"><Link to="/home" aria-label="Back to Home"><ArrowLeft /></Link> Search Results</h1>
        <SearchBar
          placeholder="Search hackathons, teams or students"
          value={query}
          onChange={event => setQuery(event.target.value)}
          onSubmit={event => {
            event.preventDefault()
            nav(`/search?q=${encodeURIComponent(query.trim())}`)
          }}
        />
        <div className="search-category-actions">
          <Link to={`/search/hackathons?q=${encodeURIComponent(query)}`}>Hackathons</Link>
          <Link to={`/search/teams?q=${encodeURIComponent(query)}`}>Find Teams</Link>
          <Link to={`/search/students?q=${encodeURIComponent(query)}`}>Find Students</Link>
        </div>
        {!term ? (
          <section className="search-initial-state" role="status">
            <Search size={22} aria-hidden="true" />
            <div>
              <h2>What are you looking for?</h2>
              <p>Search hackathons, teams, students, or skills such as Python and UI/UX.</p>
            </div>
          </section>
        ) : hasResults ? (
          <section className="detail-section">
            <h2>Results for “{query.trim()}”</h2>
            <div className="suggested-results">
              {matchingEvents.map(event => <Link key={event.slug} to={`/competitions/${event.slug}`}>{event.fullName}</Link>)}
              {matchingTeams.map(team => <Link key={team.slug} to={`/teams/${team.slug}`}>{team.name}</Link>)}
              {matchingStudents.map(student => <Link key={student.slug} to={`/students/${student.slug}`}>{student.name}</Link>)}
            </div>
          </section>
        ) : (
          <p className="empty-state" role="status">No results match “{query.trim()}”. Try another search.</p>
        )}
      </main>
    </PageFrame>
  )
}
function SearchCategory({type}){
  const [params]=useSearchParams()
  const [query,setQuery]=useState(params.get('q')??'')
  const {teams}=useAppState()
  const filters=useFilterState()
  const title=type==='hackathons'?'Hackathons':type==='teams'?'Teams':'Students'
  const filterType=type==='hackathons'?'competition':type==='teams'?'team':'student'
  const matchingRows=type==='hackathons'
    ?events.filter(event=>`${event.name} ${event.fullName} ${event.category} ${event.place}`.toLowerCase().includes(query.toLowerCase()))
    :type==='teams'
      ?teams.filter(team=>`${team.name} ${team.hackathon} ${team.missing} ${team.skills.join(' ')}`.toLowerCase().includes(query.toLowerCase()))
      :students.filter(student=>`${student.name} ${student.title} ${student.skills.join(' ')}`.toLowerCase().includes(query.toLowerCase()))
  const rows=filterItems(matchingRows,filterType,filters.applied)
  return <PageFrame><main className="page-content listing-content"><h1 className="page-title-with-back"><Link to={`/search?q=${encodeURIComponent(query)}`} aria-label="Back to Search Results"><ArrowLeft/></Link> Search {title}</h1><SearchBar placeholder={type==='hackathons'?'Search competitions...':type==='teams'?'Search teams...':'Search students by name or skill...'} value={query} onChange={e=>setQuery(e.target.value)} onFilter={()=>filters.setIsOpen(true)}/>{filters.isOpen&&<FilterPanel type={filterType} selected={filters.draft} onToggle={filters.update} onApply={filters.apply} onClose={()=>filters.setIsOpen(false)}/>}<div className="event-list">{type==='hackathons'&&rows.map(event=><article className="search-result-card" key={event.slug}><h3>{event.fullName}</h3><p>{event.place} · {event.dates} · {event.prize}</p><Link className="button button-blue" to={`/competitions/${event.slug}`}>View Hackathon</Link></article>)}{type==='teams'&&rows.map(team=><article className="search-result-card" key={team.slug}><h3>{team.name}</h3><p>{team.hackathon} · {team.members}/{team.maxMembers} members</p><p>Missing skill: {team.missing}</p><Link className="button button-blue" to={`/teams/${team.slug}`}>View Team</Link></article>)}{type==='students'&&rows.map(student=><article className="search-result-card student-search-result" key={student.slug}><PersonAvatar name={student.name} image={student.image}/><div><h3>{student.name}</h3><p>{student.title} · {student.match}% match</p></div><Link className="button button-blue" to={`/students/${student.slug}`}>View Profile</Link></article>)}</div>{!rows.length&&<p className="empty-state" role="status">{noResultsMessage(title.toLowerCase(),query,filters.applied)}</p>}</main></PageFrame>
}
function CompetitionDetails(){
  const {slug}=useParams()
  const event=events.find(item=>item.slug===slug)
  if(!event)return <PageFrame><main className="page-content destination-content"><h1 className="page-title-with-back"><Link to="/hackathons" aria-label="Back to Hackathons"><ArrowLeft/></Link> Competition Details</h1><p className="empty-state" role="status">This competition could not be found.</p></main></PageFrame>
  const competitionQuery=`?competition=${encodeURIComponent(event.id)}`
  return <PageFrame><main className="page-content destination-content"><h1 className="page-title-with-back"><Link to="/hackathons" aria-label="Back to Hackathons"><ArrowLeft/></Link> Competition Details</h1><div className="competition-title"><div className="competition-icon"><CalendarDays/></div><h2>{event.name}</h2></div><div className="competition-facts"><span><CalendarDays/>{event.dates}</span><span><UsersRound/>{event.minTeamSize}–{event.maxTeamSize} members</span><span><MapPin/>{event.place}</span><strong><Trophy/>Prize: {event.prize}</strong></div><section className="detail-section competition-about"><h2>About</h2><p>{event.description}</p></section><div className="competition-actions"><Link className="button button-outline" to={`/available-teams${competitionQuery}`}>Join Available Teams</Link><Link className="button button-blue" to={`/create-team${competitionQuery}`}>Create Team</Link></div></main></PageFrame>
}
function AvailableTeams(){
  const [params]=useSearchParams()
  const {teams}=useAppState()
  const competitionId=params.get('competition')||'medathon'
  const competition=events.find(event=>event.id===competitionId)
  if(!competition)return <PageFrame><main className="page-content destination-content"><h1 className="page-title-with-back"><Link to="/hackathons" aria-label="Back to Hackathons"><ArrowLeft/></Link> Available Teams</h1><p className="empty-state" role="status">This competition could not be found. Return to Hackathons and choose a competition.</p></main></PageFrame>
  const availableTeams=teams.filter(team=>team.competitionId===competition.id&&team.status==='recruiting')
  const createTeamUrl=`/create-team?competition=${encodeURIComponent(competition.id)}`
  return <PageFrame><main className="page-content destination-content"><h1 className="page-title-with-back"><Link to={`/competitions/${competition.slug}`} aria-label="Back to competition"><ArrowLeft/></Link> Available Teams</h1><h2 className="subhead">Teams for {competition.name}</h2><p className="page-subtitle">Teams recruiting for this competition</p><div className="student-list available-team-list">{availableTeams.map(team=><TeamCard key={team.slug} team={team}/>)}</div>{!availableTeams.length&&<section className="empty-state" role="status"><p>No teams are currently recruiting for {competition.name}.</p><Link className="button button-blue detail-action" to={createTeamUrl}>Create a Team</Link></section>}</main></PageFrame>
}
function CreateTeam(){
  const {teamDraft,setTeamDraft,teams,setTeams}=useAppState()
  const nav=useNavigate()
  const location=useLocation()
  const params=new URLSearchParams(location.search)
  const editing=params.get('edit')==='true'
  const teamSlug=params.get('team')
  const team=editing?teams.find(item=>item.slug===teamSlug):null
  const requestedCompetitionId=params.get('competition')
  const competitionId=requestedCompetitionId||team?.competitionId||teamDraft.competitionId||'medathon'
  const competition=events.find(item=>item.id===competitionId)
  const [editState,setEditState]=useState({slug:null,draft:null})
  const [error,setError]=useState('')
  useEffect(()=>{
    if(!editing&&requestedCompetitionId&&teamDraft.competitionId!==requestedCompetitionId){
      setTeamDraft({name:'',idea:'',skills:['AI/ML','UI/UX','Data Analysis'],roles:['Data Analyst','Mobile App Developer'],availability:[],competitionId:requestedCompetitionId})
    }
  },[editing,requestedCompetitionId,teamDraft.competitionId,setTeamDraft])
  const draft=editing&&team?(editState.slug===team.slug?editState.draft:teamToDraft(team)):teamDraft
  const set=(key,value)=>{
    if(editing){setError('');setEditState({slug:team?.slug,draft:{...draft,[key]:value}})}
    else setTeamDraft(current=>({...current,[key]:value}))
  }
  const toggle=(key,value)=>set(key,draft[key].includes(value)?draft[key].filter(item=>item!==value):[...draft[key],value])
  const save=e=>{
    e.preventDefault()
    if(editing){
      if(!team)return
      if(!draft.skills.length){setError('Select at least one required skill.');return}
      const competition=events.find(item=>item.id===team.competitionId)
      const maxMembers=competition?.maxTeamSize??team.maxMembers
      if(team.members>maxMembers){setError(`This team already exceeds ${competition?.name??'its competition'}'s team limit.`);return}
      const updatedName=draft.name.trim()
      const updatedIdea=draft.idea.trim()
      if(!updatedName){setError('Enter a team name.');return}
      if(!updatedIdea){setError('Enter a project idea.');return}
      setError('')
      setTeams(current=>current.map(item=>item.slug===team.slug?{...item,name:updatedName,idea:updatedIdea,skills:uniqueSkills(draft.skills),roles:draft.roles.map(role=>role.trim()).filter(Boolean),maxMembers,availability:[...draft.availability]}:item))
      nav(`/teams/${team.slug}?updated=true`)
      return
    }
    if(!competition){setError('Choose a valid competition before creating a team.');return}
    setTeamDraft(current=>({...current,competitionId:competition.id}))
    nav('/team-setup')
  }
  if(editing&&!team)return <PageFrame><main className="page-content destination-content"><h1 className="page-title-with-back"><Link to="/team-management" aria-label="Back to Team Management"><ArrowLeft/></Link> Edit Team Details</h1><p className="empty-state" role="status">This team could not be found.</p><Link className="button button-blue detail-action" to="/team-management">Return to Team Management</Link></main></PageFrame>
  const availabilityOptions=Array.from(new Set([...(draft.availability??[]),'Weekdays','Weekends','Flexible']))
  return <PageFrame><main className="page-content destination-content"><h1 className="page-title-with-back"><Link to={editing?`/team-management?team=${team.slug}`:competition?`/competitions/${competition.slug}`:'/hackathons'} aria-label={editing?'Back to Team Management':'Back to Competition'}><ArrowLeft/></Link> {editing?'Edit Team Details':'Create Team'}</h1><p className="page-subtitle">{editing?'Update your team information.':competition?`Build your team for ${competition.name}.`:'Choose a competition to create a team.'}</p>{!editing&&!competition&&<p className="form-error" role="alert">Return to Hackathons and select a competition before continuing.</p>}<form className="profile-form team-create-form" onSubmit={save}><label>Team Name<input required placeholder="ex:MedAI" value={draft.name} onChange={e=>set('name',e.target.value)}/></label><label>Project Idea<textarea required rows="3" placeholder="ex:An AI-powered assistant that helps patients understand symptoms and find the right care." value={draft.idea} onChange={e=>set('idea',e.target.value)}/></label><SkillPicker label="Required Skills" value={draft.skills} onChange={skills=>set('skills',skills)}/>{editing&&<><fieldset><legend>Availability</legend><div className="choice-row">{availabilityOptions.map(option=><button type="button" key={option} aria-pressed={draft.availability.includes(option)} className={`choice-chip ${draft.availability.includes(option)?'selected':''}`} onClick={()=>toggle('availability',option)}>{option}</button>)}</div></fieldset><section className="setup-summary"><h2>Open Roles</h2>{draft.roles.map((role,index)=><label className="role-row" key={`${team.slug}-${index}`}><input value={role} aria-label={`Open role ${index+1}`} placeholder="e.g. Data Analyst" onChange={e=>set('roles',draft.roles.map((item,itemIndex)=>itemIndex===index?e.target.value:item))}/><span>· 1 spot</span><button type="button" aria-label={`Remove role ${index+1}`} onClick={()=>set('roles',draft.roles.filter((_,itemIndex)=>itemIndex!==index))}>×</button></label>)}<button className="add-role" type="button" onClick={()=>set('roles',[...draft.roles,''])}>＋ Add role</button></section></>}{error&&<p className="form-error" role="alert">{error}</p>}{editing?<div className="form-actions"><Link className="button button-outline" to={`/team-management?team=${team.slug}`}>Cancel</Link><button className="button button-blue" type="submit">Save Changes</button></div>:<button className="button button-blue" type="submit" disabled={!competition}>Continue to Team Setup</button>}</form></main></PageFrame>
}
function TeamSetup(){
  const {teamDraft,setTeamDraft,teams,setTeams,profile}=useAppState()
  const nav=useNavigate()
  const competition=events.find(event=>event.id===teamDraft.competitionId)
  const [roleEntries,setRoleEntries]=useState(()=>teamDraft.roles.map((value,index)=>({id:`existing-role-${index}`,value})))
  const roleInputs=useRef({})
  const nextFocusedRole=useRef(null)
  const updateRoles=entries=>{
    setRoleEntries(entries)
    setTeamDraft(current=>({...current,roles:entries.map(entry=>entry.value)}))
  }
  const addRole=(value='')=>{
    const entry={id:`new-role-${nextTeamRoleId++}`,value}
    nextFocusedRole.current=entry.id
    updateRoles([...roleEntries,entry])
  }
  const createTeam=()=>{
    if(!competition||!teamDraft.name.trim()||!teamDraft.idea.trim())return
    const baseSlug=`${teamDraft.name.trim().toLowerCase().replace(/[^a-z0-9]+/g,'-')||'my-team'}-${competition.id}`
    let slug=baseSlug
    let suffix=2
    while(teams.some(team=>team.slug===slug)){slug=`${baseSlug}-${suffix}`;suffix+=1}
    const n=competition.maxTeamSize
    const createdTeam={
      slug,
      competitionId:competition.id,
      ownerId:profile.id,
      name:teamDraft.name.trim(),
      hackathon:competition.name,
      match:90,
      missing:teamDraft.skills[0]||'Team Member',
      members:1,
      maxMembers:n,
      idea:teamDraft.idea.trim(),
      skills:uniqueSkills(teamDraft.skills),
      availability:[...(teamDraft.availability??[])],
      roles:roleEntries.map(entry=>entry.value.trim()).filter(Boolean),
      status:'recruiting'
    }
    setTeams(current=>[createdTeam,...current])
    setTeamDraft({name:'',idea:'',skills:['AI/ML','UI/UX','Data Analysis'],roles:['Data Analyst','Mobile App Developer'],availability:[],competitionId:competition.id})
    nav(`/teams/${createdTeam.slug}?created=true`)
  }
  if(!competition)return <PageFrame><main className="page-content destination-content"><h1 className="page-title-with-back"><Link to="/hackathons" aria-label="Back to Hackathons"><ArrowLeft/></Link> Team Setup</h1><p className="empty-state" role="status">Choose a competition before creating a team.</p><Link className="button button-blue detail-action" to="/hackathons">Browse Hackathons</Link></main></PageFrame>
  return <PageFrame><main className="page-content destination-content"><h1 className="page-title-with-back"><Link to={`/create-team?competition=${encodeURIComponent(competition.id)}`} aria-label="Back to Create Team"><ArrowLeft/></Link> Team Setup</h1><p className="page-subtitle">Set your skills and roles for {competition.name}.</p><section className="setup-summary"><h2>Required Skills</h2><p>{teamDraft.skills.join(' · ')||'Add the skills your project needs'}</p></section><section className="setup-summary"><h2>Open Roles</h2>{roleEntries.map((entry,index)=><label className="role-row" key={entry.id}><input ref={node=>{if(node){roleInputs.current[entry.id]=node;if(nextFocusedRole.current===entry.id){node.focus();nextFocusedRole.current=null}}else delete roleInputs.current[entry.id]}} value={entry.value} placeholder="e.g. Data Analyst" aria-label={`Open role ${index+1}`} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();addRole()}}} onChange={event=>updateRoles(roleEntries.map(role=>role.id===entry.id?{...role,value:event.target.value}:role))}/><span>· 1 spot</span><button type="button" aria-label={`Remove ${entry.value||`role ${index+1}`}`} onClick={()=>updateRoles(roleEntries.filter(role=>role.id!==entry.id))}>×</button></label>)}<button className="add-role" type="button" onClick={()=>addRole()}>＋ Add role</button><p className="helper-text">Role assignments can be updated in Team Management</p></section><section className="setup-summary"><h2>Allowed Team Size</h2><p>{competition.minTeamSize}–{competition.maxTeamSize} members</p></section><button className="button button-blue detail-action" type="button" disabled={!teamDraft.name.trim()||!teamDraft.idea.trim()} onClick={createTeam}>Create Team <ArrowRight size={18}/></button></main></PageFrame>
}

function SetPreferences() {
  const { preferences, setPreferences, authState, setAuthState, registrationDraft, setVerificationEmail } = useAppState()
  const nav = useNavigate()
  const ad = useAdaptiveForm('set-preferences', { idle: true })
  const saveInProgress = useRef(false)

  const [saveError, setSaveError] = useState('')
  const [saving, setSaving] = useState(false)

  const toggle = (field, val) =>
    setPreferences(p => ({
      ...p,
      [field]: p[field].includes(val)
        ? p[field].filter(x => x !== val)
        : [...p[field], val]
    }))

  const chips = (field, values) => (
    <div className="choice-row">
      {values
        .filter((v, i) => !ad.simplified || i < 3 || preferences[field].includes(v))
        .map(v => (
          <button
            key={v}
            type="button"
            aria-pressed={preferences[field].includes(v)}
            className={`choice-chip ${preferences[field].includes(v) ? 'selected' : ''}`}
            onClick={() => toggle(field, v)}
          >
            {v}
          </button>
        ))}
    </div>
  )

  const handleSave = async () => {
    setSaveError('')

    if (
      !preferences.skills.length ||
      !preferences.interests.length ||
      !preferences.availability.length ||
      !preferences.workStyle ||
      !preferences.commitment
    ) {
      const message = 'Please select at least one option in each section.'
      ad.recordError('preferences', message)
      setSaveError(message)
      return
    }

    if (saveInProgress.current) return
    saveInProgress.current = true
    setSaving(true)

    try {
      if (!authState.user && registrationDraft.email && registrationDraft.password) {
        const { data, error } = await supabase.auth.signUp({
          email: registrationDraft.email,
          password: registrationDraft.password,
          options: {
            data: {
              full_name: registrationDraft.fullName,
              email: registrationDraft.email,
              university: registrationDraft.university,
              skills: preferences.skills,
              interests: preferences.interests,
              availability: preferences.availability,
              work_style: preferences.workStyle,
              commitment_level: preferences.commitment
            }
          }
        })
        if (error) throw error
        if (!data.user) throw new Error('Supabase did not return a new user. Please try again.')
        if (data.user.identities?.length === 0) throw new Error('We could not create an account with that email. Try logging in or use a different email.')

        const requiresEmailConfirmation = !(data.user.email_confirmed_at || data.user.confirmed_at)
        if (!requiresEmailConfirmation) {
          throw new Error('Email confirmation is not enabled for this Supabase project. Enable Confirm email to require a verification code.')
        }

        // Supabase may return a session for an unconfirmed account. Clear it locally,
        // while still routing the user directly to OTP verification.
        if (data.session) {
          await supabase.auth.signOut({ scope: 'local' })
          const { data: sessionData } = await supabase.auth.getSession()
          if (!sessionData.session) setAuthState({ loading: false, user: null, hasPreferences: false })
        }

        const email = registrationDraft.email.trim()
        setVerificationEmail(email)
        rememberPendingVerificationEmail(email)
        nav('/verify-email')
        return
      }

      const { data: { user }, error: userError } =
        await supabase.auth.getUser()

      if (userError) throw userError
      if (!user) throw new Error('Please log in again to save your preferences.')

      const { data: savedProfile, error } = await supabase
        .from('profiles')
        .update({
          skills: preferences.skills,
          interests: preferences.interests,
          availability: preferences.availability,
          work_style: preferences.workStyle,
          commitment_level: preferences.commitment
        })
        .eq('id', user.id)
        .select('id')
        .maybeSingle()

      if (error) throw error
      if (!savedProfile) throw new Error('Your profile record could not be found. Please sign out and register again.')

      setAuthState(current => ({ ...current, loading: false, hasPreferences: true }))

      nav('/home')

    } catch (error) {
      ad.recordError('preferences', 'Preferences could not be saved')
      setSaveError(error.message || 'Could not save preferences. Please try again.')
    } finally {
      saveInProgress.current = false
      setSaving(false)
    }
  }

  return (
    <PageFrame activeNav={false} showHeader={false} adaptive={false}>
      <main className="page-content destination-content">
        <>
        <h1 className="page-title-with-back">
          <Link to="/complete-profile" aria-label="Back to previous page">
            <ArrowLeft />
          </Link>
          Set Your Preferences
        </h1>

        <p className="page-subtitle">
          Help us recommend teammates who match your goals.
        </p>

        <div className="step-progress">
          <span>Step 2 of 2</span>
          <i><b /></i>
        </div>

        <AdaptiveStatus {...ad.status} showContrast={false} />

        {ad.simplified && (
          <button
            type="button"
            className="adaptive-show-optional"
            onClick={ad.showOptionalFields}
          >
            Show all options
          </button>
        )}

        <section className="preference-section">
          <h2>Preferred Skills <small>Select multiple</small></h2>
          <SkillPicker value={preferences.skills} onChange={skills=>setPreferences(current=>({...current,skills}))} label="Choose your preferred skills" />
        </section>

        <section className="preference-section">
          <h2>Interests <small>Select multiple</small></h2>
          {chips('interests', [
            'Artificial Intelligence', 'App Development',
            'Healthcare Innovation', 'Entrepreneurship', 'Research'
          ])}
        </section>

        <section className="preference-section">
          <h2>Availability <small>Select multiple</small></h2>
          {chips('availability', [
            'Weekdays', 'Weekends', 'Evenings', 'Flexible'
          ])}
        </section>

        <ChoiceSection
          title="Preferred Work Style"
          options={['Remote', 'In-person', 'Hybrid']}
          value={preferences.workStyle}
          onChange={v => setPreferences(p => ({ ...p, workStyle: v }))}
        />

        <ChoiceSection
          title="Commitment Level"
          options={['Casual', 'Moderate', 'Highly Committed']}
          value={preferences.commitment}
          onChange={v => setPreferences(p => ({ ...p, commitment: v }))}
        />

        {saveError && (
          <p className="form-error" role="alert">{saveError}</p>
        )}

        <div className="form-actions">
          <Link className="button button-outline" to="/complete-profile">
            Back
          </Link>

          <button
            className="button button-blue"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
        </>
      </main>
    </PageFrame>
  )
}

function VerifyEmail() {
  const { verificationEmail, setVerificationEmail, setRegistrationDraft, setAuthState } = useAppState()
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [resending, setResending] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(60)
  const [errorMessage, setErrorMessage] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const inputRef = useRef(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!secondsLeft) return undefined

    const timer = window.setInterval(
      () => setSecondsLeft(seconds => Math.max(0, seconds - 1)),
      1000
    )

    return () => window.clearInterval(timer)
  }, [secondsLeft])

  const handleVerify = async event => {
    event.preventDefault()

    if (code.length !== 8 || verifying || !verificationEmail) return

    setVerifying(true)
    setErrorMessage('')
    setStatusMessage('')

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: verificationEmail,
        token: code,
        type: 'signup'
      })

      if (error) throw error

      const verifiedUser = data?.user

      if (
        !verifiedUser ||
        !(verifiedUser.email_confirmed_at || verifiedUser.confirmed_at)
      ) {
        throw new Error(
          'Supabase did not confirm this email. Please check the code and try again.'
        )
      }

      if (data.session) {
        const { error: signOutError } = await supabase.auth.signOut({
          scope: 'local'
        })

        const { data: sessionData } = await supabase.auth.getSession()

        if (sessionData.session) {
          throw signOutError || new Error(
            'Email was verified, but this session could not be cleared. Please try again.'
          )
        }
      }

      setAuthState({
        loading: false,
        user: null,
        hasPreferences: false
      })

      setRegistrationDraft(emptyRegistrationDraft)
      setVerificationEmail('')
      rememberPendingVerificationEmail('')
      setCode('')

      navigate('/login', {
        replace: true,
        state: { verificationSuccess: true }
      })
    } catch (error) {
      const message = error.message || ''

      setErrorMessage(
        /expired|invalid|token|used|otp/i.test(message)
          ? 'That code is incorrect, expired, or already used. Request a new code and try again.'
          : message || 'Could not verify your email. Check your connection and try again.'
      )
    } finally {
      setVerifying(false)
    }
  }

  const handleResend = async () => {
    if (secondsLeft > 0 || resending || !verificationEmail) return

    setResending(true)
    setErrorMessage('')
    setStatusMessage('')

    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: verificationEmail
      })

      if (error) throw error

      setCode('')
      setSecondsLeft(60)
      setStatusMessage('A new verification code has been sent.')
    } catch (error) {
      setErrorMessage(
        error.message || 'The code could not be resent. Check your connection and try again.'
      )
    } finally {
      setResending(false)
    }
  }

  return (
    <PageFrame activeNav={false} showHeader={false} adaptive={false}>
      <main className="page-content destination-content email-verification-page">
        <h1 className="page-title-with-back">
          <Link to="/complete-profile" aria-label="Back to registration">
            <ArrowLeft />
          </Link>
          Verify Your Email
        </h1>

        <p className="page-subtitle">
          Enter the eight-digit code we sent to{' '}
          <strong>{verificationEmail || 'your email address'}</strong>.
        </p>

        <form className="profile-form" onSubmit={handleVerify} noValidate>
          <label htmlFor="email-otp">Email verification code</label>

          <input
            ref={inputRef}
            id="email-otp"
            name="otp"
            className="otp-code-input"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{8}"
            maxLength={8}
            value={code}
            onChange={event => {
              setCode(event.target.value.replace(/\D/g, '').slice(0, 8))
              setErrorMessage('')
            }}
            aria-describedby="otp-hint"
            aria-invalid={Boolean(errorMessage)}
            disabled={!verificationEmail || verifying}
          />

          <small id="otp-hint">
            Enter all eight digits. You can paste the full code.
          </small>

          {errorMessage && (
            <p className="form-error" role="alert">
              {errorMessage}
            </p>
          )}

          {statusMessage && (
            <p className="verification-success" role="status">
              {statusMessage}
            </p>
          )}

          <button
            className="button button-blue"
            type="submit"
            disabled={code.length !== 8 || verifying || !verificationEmail}
          >
            {verifying ? 'Verifying…' : 'Verify Email'}
          </button>
        </form>

        <button
          className="button button-outline resend-code-button"
          type="button"
          onClick={handleResend}
          disabled={secondsLeft > 0 || resending || !verificationEmail}
        >
          {resending
            ? 'Sending…'
            : secondsLeft > 0
              ? `Resend Code in ${secondsLeft}s`
              : 'Resend Code'}
        </button>

        {!verificationEmail && (
          <p className="form-error" role="alert">
            No pending verification email was found. Please start registration again.
          </p>
        )}
      </main>
    </PageFrame>
  )
}

function SkillPicker({value,onChange,label='Skills'}){
  const [adding,setAdding]=useState(false)
  const [customSkill,setCustomSkill]=useState('')
  const customSkillInput=useRef(null)
  const selected=uniqueSkills(value??[])
  useEffect(()=>{if(adding)customSkillInput.current?.focus()},[adding])
  const revealCustomSkill=()=>{
    if(adding)customSkillInput.current?.focus()
    else setAdding(true)
  }
  const toggle=skill=>onChange(selected.some(item=>item.toLocaleLowerCase()===skill.toLocaleLowerCase())?selected.filter(item=>item.toLocaleLowerCase()!==skill.toLocaleLowerCase()):uniqueSkills([...selected,skill]))
  const addCustom=()=>{
    const cleaned=customSkill.trim()
    if(cleaned)onChange(uniqueSkills([...selected,cleaned]))
    setCustomSkill('')
    customSkillInput.current?.focus()
  }
  return <fieldset className="skill-picker"><legend>{label}</legend><div className="selected-skills" aria-label="Selected skills">{selected.map(skill=><span className="selected-skill" key={skill}>{skill}<button type="button" aria-label={`Remove ${skill}`} onClick={()=>toggle(skill)}>×</button></span>)}</div><div className="choice-row">{uniqueSkills(skillOptions).map(skill=><button key={skill} type="button" aria-pressed={selected.some(item=>item.toLocaleLowerCase()===skill.toLocaleLowerCase())} className={`choice-chip ${selected.some(item=>item.toLocaleLowerCase()===skill.toLocaleLowerCase())?'selected':''}`} onClick={()=>toggle(skill)}>{skill}</button>)}<button type="button" className="choice-chip add-skill-button" aria-expanded={adding} onClick={revealCustomSkill}>+ Add Skill</button></div>{adding&&<div className="custom-skill-form"><label htmlFor={`${label.toLowerCase().replace(/[^a-z0-9]+/g,'-')}-custom-skill`}>Custom skill</label><div><input ref={customSkillInput} id={`${label.toLowerCase().replace(/[^a-z0-9]+/g,'-')}-custom-skill`} type="text" value={customSkill} onChange={event=>setCustomSkill(event.target.value)} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();addCustom()}}} maxLength={50} placeholder="Enter a skill"/><button className="button button-outline" type="button" onClick={addCustom} disabled={!customSkill.trim()}>Add</button></div></div>}</fieldset>
}
function ChoiceSection({title,options,value,onChange}){return <section className="preference-section"><h2>{title}<small>Choose one</small></h2><div className="choice-row">{options.map(o=><button key={o} type="button" aria-pressed={value===o} className={`choice-chip ${value===o?'selected':''}`} onClick={()=>onChange(o)}>{o}</button>)}</div></section>}

function CompleteProfile() {
  const { authState, setProfile, registrationDraft, setRegistrationDraft, setVerificationEmail } = useAppState()
  const nav = useNavigate()
  const [confirm, setConfirm] = useState('')

  const ad = useAdaptiveForm('complete-profile')

  const handleSubmit = (e) => {
    e.preventDefault()
    const f = e.currentTarget

    const ok = ad.validate(f, [
      {
        name: 'fullName',
        message: 'Enter your full name.',
        test: v => v.trim().length > 0
      },
      {
        name: 'email',
        message: 'Enter a valid email address.',
        test: isValidEmail
      },
      {
        name: 'password',
        message: 'Password must be at least 8 characters.',
        test: v => v.length >= 8
      },
      {
        name: 'confirm',
        message: 'Passwords do not match. Please try again.',
        test: v => v.length > 0 && v === f.elements.password.value
      },
      {
        name: 'university',
        message: 'Enter your university.',
        test: v => v.trim().length > 0
      }
    ])

    if (!ok) return

    const fullName = f.elements.fullName.value.trim()
    const email = f.elements.email.value.trim()
    const password = f.elements.password.value
    const university = f.elements.university.value.trim()

    setVerificationEmail('')
    rememberPendingVerificationEmail('')
    setRegistrationDraft({ fullName, email, password, university })
    if (!authState.user) {
      setProfile(p => ({ ...p, name: fullName, email, university }))
    }
    nav('/set-preferences')
  }

  return (
    <PageFrame activeNav={false} showHeader={false} adaptive={false}>
      <main className="page-content destination-content">
        <h1 className="page-title-with-back">
          <Link to="/" aria-label="Back to login">
            <ArrowLeft />
          </Link>
          Complete Your Profile
        </h1>

        {!ad.simplified && (
          <p className="page-subtitle">
            Create your account and tell us a little about yourself
          </p>
        )}

        <div className="step-progress">
          <span>Step 1 of 2</span>
          <i><b /></i>
        </div>

        <AdaptiveStatus {...ad.status} />

        <form
          className="profile-form complete-profile-form"
          noValidate
          onSubmit={handleSubmit}
        >
          <h2>Account Information</h2>

          <label>
            Full Name
            <input
              name="fullName"
              required
              placeholder="Enter your full name"
              value={registrationDraft.fullName}
              onChange={e => setRegistrationDraft(current => ({ ...current, fullName: e.target.value }))}
              {...ad.fieldProps('fullName')}
              {...ad.hesitationProps('fullName')}
            />
          </label>
          <FieldError id="fullName" message={ad.fieldErrors.fullName} />

          <label>
            Email
            <input
              name="email"
              type="email"
              required
              placeholder="Enter your email"
              value={registrationDraft.email}
              onChange={e => {
                setRegistrationDraft(current => ({ ...current, email: e.target.value }))
                if (isValidEmail(e.target.value)) ad.clearFieldError('email')
              }}
              {...ad.fieldProps('email')}
              {...ad.hesitationProps('email')}
            />
          </label>
          <FieldError id="email" message={ad.fieldErrors.email} />

          <label>
            Password
            <input
              name="password"
              type="password"
              required
              minLength="8"
              placeholder="Create a password"
              value={registrationDraft.password}
              onChange={e => setRegistrationDraft(current => ({ ...current, password: e.target.value }))}
              {...ad.fieldProps('password')}
              {...ad.hesitationProps('password')}
            />
          </label>
          <FieldError id="password" message={ad.fieldErrors.password} />

          <label>
            Confirm Password
            <input
              name="confirm"
              type="password"
              required
              minLength="8"
              placeholder="Re-enter your password"
              value={confirm}
              onChange={e => setConfirm(e.target.value)}
              {...ad.fieldProps('confirm')}
              {...ad.hesitationProps('confirm')}
            />
          </label>
          <FieldError id="confirm" message={ad.fieldErrors.confirm} />

          {ad.summary && (
            <p className="form-error" role="alert">{ad.summary}</p>
          )}

          <h2>Academic Profile</h2>

          {ad.simplified ? (
            <button
              type="button"
              className="adaptive-show-optional"
              onClick={ad.showOptionalFields}
            >
              Show optional fields
            </button>
          ) : (
            <button type="button" className="upload-photo">
              <CircleUserRound size={46} />
              <span>
                Upload Photo
                <small>Profile picture · Optional</small>
              </span>
            </button>
          )}

          <label>
            University
            <input
              name="university"
              required
              placeholder="Your university"
              value={registrationDraft.university}
              onChange={e => setRegistrationDraft(current => ({ ...current, university: e.target.value }))}
              {...ad.fieldProps('university')}
              {...ad.hesitationProps('university')}
            />
          </label>
          <FieldError id="university" message={ad.fieldErrors.university} />

          <button className="button button-blue" type="submit">Continue</button>
        </form>

        <p className="login-return">
          Already have an account? <Link to="/">Log In</Link>
        </p>
      </main>
    </PageFrame>
  )
}
function SelectTeam(){const [params]=useSearchParams();const {teams,profile}=useAppState();const student=students.find(item=>item.slug===params.get('student'));if(!student)return <PageFrame><main className="page-content destination-content"><h1 className="page-title-with-back"><Link to="/find-teammates" aria-label="Back to teammates"><ArrowLeft/></Link> Select Team</h1><p className="empty-state" role="status">Choose a student from Teammates before sending an invitation.</p></main></PageFrame>;const current=teams.filter(team=>team.status==='current'||team.ownerId===profile.id);return <PageFrame><main className="page-content destination-content"><h1 className="page-title-with-back"><Link to={`/students/${student.slug}`} aria-label="Back to student profile"><ArrowLeft/></Link> Select Team</h1><p className="page-subtitle">Choose which team will send this invitation.</p>{current.map(team=><article className="search-result-card" key={team.slug}><h3>{team.name}</h3><p>{team.hackathon} · {team.members}/{team.maxMembers} members</p><Link className="button button-blue compact-action" to={`/confirm-invitation?student=${encodeURIComponent(student.slug)}&team=${encodeURIComponent(team.slug)}`}>Select {team.name}</Link></article>)}{!current.length&&<p className="empty-state" role="status">Create a team before sending an invitation.</p>}<Link className="button button-blue detail-action" to="/hackathons">Create a Team Through a Competition</Link></main></PageFrame>}
function ConfirmInvitation(){const [params]=useSearchParams();const {teams,profile,setSentInvites}=useAppState();const student=students.find(item=>item.slug===params.get('student'));const team=teams.find(item=>item.slug===params.get('team'));const nav=useNavigate();if(!student||!team)return <PageFrame><main className="page-content destination-content"><h1 className="page-title-with-back"><Link to="/find-teammates" aria-label="Back to teammates"><ArrowLeft/></Link> Confirm Invitation</h1><p className="empty-state" role="status">The student or team for this invitation could not be found.</p><Link className="button button-blue detail-action" to="/find-teammates">Return to Teammates</Link></main></PageFrame>;return <PageFrame><main className="page-content destination-content"><h1 className="page-title-with-back"><Link to={`/select-team?student=${encodeURIComponent(student.slug)}`} aria-label="Back to Select Team"><ArrowLeft/></Link> Confirm Invitation</h1><h2 className="subhead">Invite {student.name} to join your team?</h2><article className="setup-summary"><h2>{team.name}</h2><p>{team.hackathon} · Team Lead: {profile.name || 'Student'}</p></article><p className="page-subtitle">The invitation will be sent by {team.name}.</p><button className="button button-blue detail-action" onClick={()=>{setSentInvites(old=>[{student:student.name,team:team.name,status:'Pending'},...old]);nav(`/feedback/invitation?student=${encodeURIComponent(student.slug)}&team=${encodeURIComponent(team.slug)}`)}}>Send Invitation</button></main></PageFrame>}
function InvitationFeedback(){const [params]=useSearchParams();const {teams}=useAppState();const student=students.find(item=>item.slug===params.get('student'));const team=teams.find(item=>item.slug===params.get('team'));if(!student||!team)return <PageFrame><main className="page-content destination-content"><h1>Invitation</h1><p className="empty-state" role="status">This invitation could not be found.</p><Link className="button button-blue detail-action" to="/invitations?tab=sent">View Sent Invitations</Link></main></PageFrame>;return <PageFrame><main className="page-content destination-content feedback-page"><div className="feedback-icon"><Check/></div><h1>Invitation Sent!</h1><p>{student.name} has been invited to join {team.name}.</p><span className="status-pill pending">⌛ Waiting for response</span><Link className="button button-blue detail-action" to="/find-teammates">Find More Teammates</Link><Link className="feedback-secondary" to="/invitations?tab=sent">View Sent Invitations</Link></main></PageFrame>}
function JoinRequestFeedback(){const [params]=useSearchParams();const {teams,joinRequests,profile}=useAppState();const team=teams.find(item=>item.slug===params.get('team'));const request=joinRequests.find(item=>item.id===params.get('request'))??joinRequests.find(item=>item.teamId===team?.slug&&item.studentId===profile.id);return <PageFrame><main className="page-content destination-content feedback-page"><div className="feedback-icon"><Check/></div><h1>Request Sent!</h1><p>{team?`Your request to join ${team.name} has been submitted.`:'Your team request has been submitted.'}</p><span className={`status-pill ${(request?.status??'Pending').toLowerCase()}`}>{request?.status==='Accepted'?'Accepted':request?.status==='Rejected'?'Rejected':'⌛ Pending team review'}</span><Link className="button button-blue detail-action" to="/find-teams">Find More Teams</Link><Link className="feedback-secondary" to="/my-teams?tab=requested">View Requested Teams</Link></main></PageFrame>}
function TeamDetails(){
  const {slug}=useParams();const [params]=useSearchParams();const {teams,joinRequests,setJoinRequests,profile}=useAppState();const team=teams.find(item=>item.slug===slug);const nav=useNavigate();const [sending,setSending]=useState(false);const isOwner=Boolean(team&&(team.ownerId===profile.id||team.status==='current'));
  if(!team)return <PageFrame><main className="page-content destination-content"><h1 className="page-title-with-back"><Link to="/find-teams" aria-label="Back to teams"><ArrowLeft/></Link> Team Details</h1><p className="empty-state" role="status">This team could not be found.</p><Link className="button button-blue detail-action" to="/find-teams">Browse Teams</Link></main></PageFrame>
  const ownRequests=joinRequests.filter(request=>request.teamId===team.slug&&request.studentId===profile.id);const ownRequest=ownRequests[ownRequests.length-1];const hasPending=ownRequest?.status==='Pending';const isMember=isOwner||ownRequest?.status==='Accepted';
  const acceptedApplicants=joinRequests.filter(request=>request.teamId===team.slug&&request.status==='Accepted').map(request=>({name:request.studentName,role:request.role,image:null}));
  const baseMembers=team.slug==='healthpulse-ai'?[{name:'Khalid Aziz',role:'Team Lead – AI',image:khalidPortrait},{name:'Omar Hassan',role:'Backend Dev',image:omarPortrait},{name:'Rana Saleh',role:'UI/UX Designer',image:ranaPortrait}]:team.status==='current'||team.ownerId===profile.id?[{name:profile.name||'Student',role:'Team Lead – AI',image:null},{name:'Aya Mutasim',role:'UI/UX Designer',image:null},{name:'Mysaa Fatani',role:'Software Engineer',image:null}]:Array.from({length:Math.max(0,team.members-acceptedApplicants.length)},(_,index)=>({name:`Team Member ${index+1}`,role:'Team member',image:null}));
  const members=[...baseMembers,...acceptedApplicants].slice(0,team.members);
  const sendRequest=()=>{if(sending||hasPending||isMember||team.members>=team.maxMembers)return;setSending(true);const request={id:`join-${profile.id}-${team.slug}-${nextJoinRequestId++}`,teamId:team.slug,studentId:profile.id,studentName:profile.name,role:profile.major,bio:profile.bio,skills:[...profile.skills],status:'Pending'};setJoinRequests(current=>current.some(item=>item.teamId===team.slug&&item.studentId===profile.id&&item.status==='Pending')?current:[...current,request]);nav(`/feedback/join?team=${encodeURIComponent(team.slug)}&request=${encodeURIComponent(request.id)}`)};
  return <PageFrame><main className="page-content destination-content"><h1 className="page-title-with-back"><Link to={isMember?'/my-teams?tab=current':'/find-teams'} aria-label="Back"><ArrowLeft/></Link> Team Details</h1>{params.get('updated')==='true'&&<p className="setup-summary" role="status">Team details saved successfully.</p>}<h1 className="team-detail-name">{team.name}</h1><div className="team-label-row"><span className="team-category-pill">{team.hackathon}</span>{!isOwner&&<MatchBadge value={team.match}/>}</div><section className="detail-section"><h2>Project Idea</h2><p>{team.idea}</p></section><section className="detail-section"><h2>Required Skills</h2><div className="skill-list">{(team.skills??[]).map(skill=><span key={skill}>{skill}</span>)}</div></section><section className="detail-section"><h2>Availability</h2><p>{team.availability?.join(' · ')||'Not specified'}</p></section><section className="detail-section"><h2>Current Members ({team.members}/{team.maxMembers})</h2><div className="team-member-list">{members.map((person,index)=><div className="team-member" key={`${person.name}-${index}`}>{person.image?<img src={person.image} alt=""/>:<span className="profile-avatar team-member-initials" aria-hidden="true">{initialsFor(person.name)}</span>}<div><strong>{person.name}</strong><span>{person.role}</span></div></div>)}</div></section><section className="detail-section"><h2>Open Roles</h2>{(team.roles??[]).map(role=><div className="open-role" key={role}><strong>{role}</strong><span>1 spot available</span></div>)}{!team.roles?.length&&<p>No open roles at the moment.</p>}</section>{isOwner?<><button className="button button-blue detail-action" onClick={()=>nav(`/join-requests/review?team=${encodeURIComponent(team.slug)}`)}>Review Join Requests</button><button className="button button-outline detail-action" onClick={()=>nav(`/team-management?team=${team.slug}`)}>Team Management</button></>:isMember?<p className="setup-summary" role="status">You are a member of this team.</p>:<button className="button button-blue detail-action" disabled={hasPending||sending||team.members>=team.maxMembers} onClick={sendRequest}>{hasPending?'Request Pending':ownRequest?.status==='Rejected'?'Send Join Request Again':team.members>=team.maxMembers?'Team Full':'Send Join Request'}</button>}</main></PageFrame>
}
function MyTeams(){const {teams,joinRequests,profile}=useAppState();const [params,setParams]=useSearchParams();const [tab,setTab]=useState(params.get('tab')==='requested'?'requested':'current');const changeTab=value=>{setTab(value);setParams({tab:value},{replace:true})};const ownRequests=joinRequests.filter(request=>request.studentId===profile.id);const acceptedTeamIds=new Set(ownRequests.filter(request=>request.status==='Accepted').map(request=>request.teamId));const current=teams.filter(team=>team.status==='current'||team.ownerId===profile.id||acceptedTeamIds.has(team.slug));const requested=ownRequests.map(request=>({request,team:teams.find(item=>item.slug===request.teamId)})).filter(item=>item.team);const shown=tab==='current'?current:requested;return <PageFrame><main className="page-content destination-content"><h1 className="page-title-with-back"><Link to="/profile" aria-label="Back to profile"><ArrowLeft/></Link> My Teams</h1><div className="segmented-control"><button className={tab==='current'?'selected':''} onClick={()=>changeTab('current')}>Current Teams</button><button className={tab==='requested'?'selected':''} onClick={()=>changeTab('requested')}>Requested Teams</button></div><div className="student-list my-teams-list">{tab==='current'?shown.map(team=><article className="my-team-card" key={team.slug}><div><h2>{team.name}</h2><p>{team.hackathon}</p></div><div className="team-card-meta"><span><UsersRound size={16}/> {team.members}/{team.maxMembers} Members</span><Link to={`/teams/${team.slug}`}>View team <ArrowRight size={17}/></Link></div><div className="member-meter">{Array.from({length:team.maxMembers},(_,index)=><i className={index<team.members?'filled':''} key={index}/>)}</div></article>):shown.map(({request,team})=><article className="my-team-card" key={request.id}><div><h2>{team.name}</h2><p>{team.hackathon}</p></div><div className="invite-status-row"><span className={`status-pill ${request.status.toLowerCase()}`}><Clock3 size={14}/>{request.status}</span><span>{request.status==='Pending'?'Waiting for team review':request.status==='Accepted'?'You joined this team':'Request declined'}</span></div><div className="team-card-meta"><span><UsersRound size={16}/> {team.members}/{team.maxMembers} Members</span><Link to={`/teams/${team.slug}`}>View team <ArrowRight size={17}/></Link></div></article>)}{!shown.length&&<p className="empty-state" role="status">{tab==='current'?'No current teams yet.':'You have not requested to join any teams yet.'}</p>}</div></main></PageFrame>}
function Invitations(){const {sentInvites,receivedInvites,setReceivedInvites,teams,setTeams,joinRequests,setJoinRequests,profile}=useAppState();const [tab,setTab]=useState(new URLSearchParams(useLocation().search).get('tab')==='received'?'received':'sent');const [actionError,setActionError]=useState('');const navigate=useNavigate();const updateReceived=(invite,status)=>{setActionError('');const inviteTeam=teams.find(team=>team.slug===invite.teamSlug);if(status==='Accepted'&&invite.status==='Pending'){if(!inviteTeam){setActionError('The team in this invitation could not be found.');return}const alreadyMember=inviteTeam.status==='current'||inviteTeam.ownerId===profile.id||joinRequests.some(request=>request.teamId===inviteTeam.slug&&request.studentId===profile.id&&request.status==='Accepted');if(!alreadyMember&&inviteTeam.members>=inviteTeam.maxMembers){setActionError(`${inviteTeam.name} is full. You cannot accept this invitation.`);return}if(!alreadyMember)setTeams(current=>current.map(team=>team.slug===inviteTeam.slug?{...team,members:team.members+1}:team));setJoinRequests(current=>current.some(request=>request.teamId===inviteTeam.slug&&request.studentId===profile.id&&request.status==='Accepted')?current:[...current,{id:`invitation-${profile.id}-${inviteTeam.slug}`,teamId:inviteTeam.slug,studentId:profile.id,studentName:profile.name,role:profile.major,bio:profile.bio,skills:[...profile.skills],status:'Accepted'}])}setReceivedInvites(current=>current.map(item=>item.teamSlug===invite.teamSlug?{...item,status}:item));navigate(`${status==='Accepted'?'/invitation-accepted':'/invitation-rejected'}?team=${encodeURIComponent(invite.teamSlug)}`)};return <PageFrame><main className="page-content destination-content"><h1 className="page-title-with-back"><Link to="/profile" aria-label="Back to profile"><ArrowLeft/></Link> Team Invitations</h1><div className="segmented-control"><button className={tab==='sent'?'selected':''} onClick={()=>setTab('sent')}>Sent</button><button className={tab==='received'?'selected':''} onClick={()=>setTab('received')}>Received</button></div><div className="invitations-heading"><h2>{tab==='sent'?'Sent invitations':'Received invitations'}</h2><span>{tab==='sent'?sentInvites.length:`${receivedInvites.length} Received`}</span></div>{actionError&&<p className="form-error" role="alert">{actionError}</p>}{tab==='sent'?sentInvites.map((invite,index)=><article className="invite-card" key={`${invite.student}-${index}`}><h2>{invite.student}</h2><p>Team invitation to {invite.team}</p><div className="invite-status-row"><span className={`status-pill ${invite.status.toLowerCase()}`}>{invite.status==='Accepted'?'Accepted ✓':invite.status==='Rejected'?'Rejected ✕':'Pending…'}</span><small>{invite.status==='Pending'?'Awaiting a response':`Invitation ${invite.status.toLowerCase()}`}</small></div></article>):receivedInvites.map((invite,index)=>{const inviteTeam=teams.find(team=>team.slug===invite.teamSlug);return <article className="team-card invite-received-card" key={`${invite.team}-${index}`}><div className="team-card-top"><div><h2>{invite.team}</h2><p>{invite.category}</p></div><MatchBadge value={invite.match}/></div><p className="team-missing"><Sparkles size={16}/> Required skill: {invite.missing}</p><div className="team-card-meta"><span><UsersRound size={16}/> {inviteTeam?.members??invite.members}/{inviteTeam?.maxMembers??4} Members</span><Link to={`/teams/${encodeURIComponent(invite.teamSlug)}`}>View team <ArrowRight size={17}/></Link></div><div className="invite-actions"><button className="button button-success" disabled={invite.status!=='Pending'} onClick={()=>updateReceived(invite,'Accepted')}>{invite.status==='Accepted'?'Accepted':'Accept'}</button><button className="button button-danger" disabled={invite.status!=='Pending'} onClick={()=>updateReceived(invite,'Rejected')}>{invite.status==='Rejected'?'Declined':'Decline'}</button></div></article>})}</main></PageFrame>}
function ReviewJoinRequest(){const [params]=useSearchParams();const {teams,joinRequests,setJoinRequests,setTeams}=useAppState();const nav=useNavigate();const requestedId=params.get('team');const team=requestedId?teams.find(item=>item.slug===requestedId):teams.find(item=>item.slug==='medai');const [error,setError]=useState('');const requests=joinRequests.filter(request=>request.teamId===team?.slug);const decide=(request,accepted)=>{if(!team||request.status!=='Pending')return;if(accepted&&team.members>=team.maxMembers){setError(`${team.name} is full. This request is still pending.`);return}setError('');if(accepted)setTeams(current=>current.map(item=>item.slug===team.slug?{...item,members:item.members+1}:item));setJoinRequests(current=>current.map(item=>item.id===request.id?{...item,status:accepted?'Accepted':'Rejected'}:item));nav(`${accepted?'/join-request-accepted':'/join-request-rejected'}?team=${encodeURIComponent(team.slug)}&request=${encodeURIComponent(request.id)}`)};if(!team)return <PageFrame><main className="page-content destination-content"><h1 className="page-title-with-back"><Link to="/profile" aria-label="Back to Profile"><ArrowLeft/></Link> Join Requests</h1><p className="empty-state" role="status">This team could not be found.</p></main></PageFrame>;return <PageFrame><main className="page-content destination-content"><h1 className="page-title-with-back"><Link to={`/team-management?team=${encodeURIComponent(team.slug)}`} aria-label="Back to team management"><ArrowLeft/></Link> Join Requests</h1><p className="page-subtitle">Review people who want to join {team.name}.</p>{error&&<p className="form-error" role="alert">{error}</p>}{requests.map(request=><article className="review-card" key={request.id}><div className="review-person"><span className="profile-avatar">{request.studentName.split(' ').map(part=>part[0]).slice(0,2).join('')}</span><div><h2>{request.studentName}</h2><p>{request.role}</p></div></div><p>{request.bio}</p><div className="skill-list">{request.skills.map(skill=><span key={skill}>{skill}</span>)}</div><div className="invite-status-row"><span className={`status-pill ${request.status.toLowerCase()}`}>{request.status}</span><span>{team.name} · {team.members}/{team.maxMembers} members</span></div>{request.status==='Pending'&&<div className="invite-actions"><button className="button button-success" onClick={()=>decide(request,true)}>Accept</button><button className="button button-danger" onClick={()=>decide(request,false)}>Reject</button></div>}</article>)}{!requests.length&&<p className="empty-state" role="status">There are no join requests for {team.name}.</p>}</main></PageFrame>}
function RequestOutcome({accepted=false}){const [params]=useSearchParams();const {teams,joinRequests}=useAppState();const team=teams.find(item=>item.slug===params.get('team'));const request=joinRequests.find(item=>item.id===params.get('request'));const reviewUrl=`/join-requests/review?team=${encodeURIComponent(team?.slug??params.get('team')??'medai')}`;if(!team||!request)return <PageFrame><main className="page-content destination-content outcome-page"><h1 className="page-title-with-back"><Link to={reviewUrl} aria-label="Back to Join Requests"><ArrowLeft/></Link> Request Outcome</h1><p className="empty-state" role="status">This join request could not be found.</p><Link className="button button-blue detail-action" to={reviewUrl}>Return to Join Requests</Link></main></PageFrame>;return <PageFrame><main className="page-content destination-content outcome-page"><h1 className="page-title-with-back"><Link to={reviewUrl} aria-label="Back to Join Requests"><ArrowLeft/></Link> Request {accepted?'Accepted':'Declined'}</h1><p className={`outcome-banner ${accepted?'success':'error'}`}>{request.studentName}'s request to join {team.name} was {accepted?'accepted':'rejected'}.</p>{accepted&&<Link className="button button-blue detail-action" to={`/team-management?team=${encodeURIComponent(team.slug)}`}>View Team Management</Link>}<Link className="button button-blue detail-action" to={reviewUrl}>Return to Join Requests</Link></main></PageFrame>}
function InvitationOutcome({accepted=false}){const [params]=useSearchParams();const {teams}=useAppState();const team=teams.find(item=>item.slug===params.get('team'));if(!team)return <PageFrame><main className="page-content destination-content outcome-page"><h1 className="page-title-with-back"><Link to="/invitations" aria-label="Back to Invitations"><ArrowLeft/></Link> Invitation {accepted?'Accepted':'Declined'}</h1><p className="empty-state" role="status">This invitation could not be found.</p><Link className="button button-blue detail-action" to="/invitations">Return to Invitations</Link></main></PageFrame>;return <PageFrame><main className="page-content destination-content outcome-page"><h1 className="page-title-with-back"><Link to="/invitations?tab=received" aria-label="Back to Invitations"><ArrowLeft/></Link> Invitation {accepted?'Accepted':'Declined'}</h1><p className="setup-summary">{accepted?`You accepted the invitation to join ${team.name}.`:`You declined the invitation to join ${team.name}.`}</p><Link className="button button-blue detail-action" to={accepted?`/teams/${team.slug}`:'/invitations?tab=received'}>{accepted?'View Team':'Return to Invitations'}</Link><Link className="button button-outline detail-action" to="/messages">View Messages</Link></main></PageFrame>}
function TeamManagement(){const [params]=useSearchParams();const {teams,joinRequests,profile}=useAppState();const requestedSlug=params.get('team');const team=requestedSlug?teams.find(item=>item.slug===requestedSlug):teams.find(item=>item.slug==='medai');if(!team)return <PageFrame><main className="page-content destination-content"><h1 className="page-title-with-back"><Link to="/profile" aria-label="Back to Profile"><ArrowLeft/></Link> Team Management</h1><p className="empty-state" role="status">This team could not be found.</p><Link className="button button-blue detail-action" to="/my-teams">Return to My Teams</Link></main></PageFrame>;const pendingCount=joinRequests.filter(request=>request.teamId===team.slug&&request.status==='Pending').length;return <PageFrame><main className="page-content destination-content"><h1 className="page-title-with-back"><Link to={`/teams/${team.slug}`} aria-label="Back to team"><ArrowLeft/></Link> Team Management</h1><section className="management-panel"><h2>Team Settings <Link to={`/create-team?edit=true&team=${encodeURIComponent(team.slug)}`} aria-label="Edit team">✎</Link></h2><div><strong>Team Name:</strong> {team.name}</div><div><strong>Team Idea:</strong> {team.idea||'Develop an app'}</div><div><strong>Team Size:</strong> {team.members}/{team.maxMembers} members</div><div><strong>Availability:</strong> {team.availability?.join(' · ')||'Not specified'}</div><Link className="button button-outline detail-action" to={`/create-team?edit=true&team=${encodeURIComponent(team.slug)}`}>Edit Team</Link></section><section className="management-panel"><h2>Member Settings <button aria-label="Edit members" type="button">✎</button></h2>{[`${profile.name || 'Student'} — Team Lead`,'Aya Mutasim — UI/UX Designer','Mysaa Fatani — Software Engineer'].map(member=><div key={member}>{member}</div>)}<Link className="review-request-link" to={`/join-requests/review?team=${encodeURIComponent(team.slug)}`}>Review Join Requests <span>{pendingCount}</span><ArrowRight/></Link></section><Link className="button button-blue detail-action" to={`/messages/${team.slug}`}>Team Chat</Link></main></PageFrame>}
function Messages(){const {messages}=useAppState();return <PageFrame activeNav={false}><main className="message-page"><h1 className="page-title-with-back"><Link to="/home" aria-label="Back to Home"><ArrowLeft/></Link> Messages</h1><h2>Recent conversations</h2>{messages.map(item=><Link className="conversation-row" key={item.id} to={`/messages/${encodeURIComponent(item.id)}`}>{item.type==='team'?<span className="conversation-avatar">{initialsFor(item.name)}</span>:<PersonAvatar name={item.name} image={item.image}/>}<div><strong>{item.name}</strong><p>{item.preview}</p></div><time>{item.time}</time>{item.unread&&<i className="unread-dot"/>}</Link>)}</main></PageFrame>}
function Chat(){
  const {id}=useParams()
  const {messages,teams,chatMessages,setChatMessages}=useAppState()
  const [draft,setDraft]=useState('')
  const groupTeam=teams.find(team=>team.slug===id)
  const person=messages.find(message=>message.id===id)
  const group=Boolean(groupTeam)
  if(!group&&!person)return <PageFrame activeNav={false}><main className="message-page"><h1 className="page-title-with-back"><Link to="/messages" aria-label="Back to Messages"><ArrowLeft/></Link> Conversation</h1><p className="empty-state" role="status">This conversation could not be found.</p><Link className="button button-blue detail-action" to="/messages">Return to Messages</Link></main></PageFrame>
  const conversation=chatMessages[id]??[]
  const title=groupTeam?.name??person.name
  return <PageFrame activeNav={false}><main className="chat-page"><header className="chat-header"><Link to="/messages" aria-label="Back to Messages"><ArrowLeft/></Link>{group?<span className="conversation-avatar">{initialsFor(title)}</span>:<PersonAvatar name={person.name} image={person.image} className="chat-person-avatar"/>}<div><strong>{title}</strong>{group&&<small>{groupTeam.members} members · {groupTeam.hackathon}</small>}</div><button aria-label="More options" type="button"><MoreHorizontal/></button></header><div className="chat-history">{conversation.map((message,index)=><div key={`${message.time}-${index}`} className={`chat-message ${message.from==='me'?'mine':''}`}><p>{message.text}</p><time>{message.time}</time></div>)}</div><form className="chat-composer" onSubmit={event=>{event.preventDefault();const text=draft.trim();if(!text)return;setChatMessages(current=>({...current,[id]:[...(current[id]??[]),{from:'me',text,time:'Now'}]}));setDraft('')}}><input aria-label="Message" value={draft} onChange={event=>setDraft(event.target.value)} placeholder={`Message ${group?'your team':person.name}...`}/><button type="submit" aria-label="Send message"><Send size={18}/> Send</button></form></main></PageFrame>
}
function UserProfile(){const {profile}=useAppState();return <PageFrame><main className="page-content destination-content user-profile-page"><h1>My Profile</h1><section className="profile-summary"><span className="profile-avatar profile-summary-avatar" aria-label={`${profile.name || 'Student'} initials`}>{initialsFor(profile.name)}</span><div><h2>{profile.name || 'Student'}</h2><p>{profile.university || 'TeamUP Student'}</p></div><Link to="/edit-profile">Edit Profile</Link></section><div className="profile-menu"><Link to="/my-teams"><span><UsersRound/></span>My Teams<ChevronRight/></Link><Link to="/invitations"><span><Mail/></span>Team Invitations &amp; Requests<b className="notification-count">{3}</b><ChevronRight/></Link><Link to="/account-settings"><span><Settings/></span>Account Settings<ChevronRight/></Link></div><section className="detail-section profile-skills"><h2>My Skills</h2><div className="profile-skills-list">{profile.skills.length ? profile.skills.map(x=><span key={x}>{x}</span>) : <span>Not added yet</span>}</div></section><section className="detail-section profile-about"><h2>About Me</h2>{profile.bio?.trim()?<p className="profile-bio-copy">{profile.bio}</p>:<p className="empty-state">Add a short introduction about yourself. <Link to="/edit-profile">Edit Profile</Link></p>}</section></main></PageFrame>}
function EditProfile(){
  const {profile,setProfile,setPreferences}=useAppState()
  const nav=useNavigate()
  const [saving,setSaving]=useState(false)
  const [saveError,setSaveError]=useState('')
  const [skills,setSkills]=useState(()=>uniqueSkills(profile.skills??[]))
  const groups=[['Personal Information',`${profile.name} · university email`],['Academic Information',`${profile.university} · ${profile.major}`],['Skills and Experience',profile.skills.join(' · ')],['Interests and Availability','Healthcare AI · Weekends · Flexible'],['Teammate Preferences','Interdisciplinary · 4-member teams']]
  const save=async e=>{
    e.preventDefault()
    setSaving(true)
    setSaveError('')
    const formData=new FormData(e.currentTarget)
    const name=String(formData.get('name')||'').trim()
    const university=String(formData.get('university')||'').trim()
    const normalizedSkills=uniqueSkills(skills)
    try{
      const {data:{user},error:userError}=await supabase.auth.getUser()
      if(userError)throw userError
      if(!user)throw new Error('Please log in again to update your profile.')
      const {data:savedProfile,error}=await supabase.from('profiles')
        .update({full_name:name,university,skills:normalizedSkills,bio:String(formData.get('bio')||'').trim()})
        .eq('id',user.id)
        .select('id, full_name, university, skills, bio')
        .maybeSingle()
      if(error)throw error
      if(!savedProfile)throw new Error('Your profile could not be found.')
      setProfile(current=>({...current,id:user.id,name:savedProfile.full_name||'Student',email:user.email||current.email,university:savedProfile.university||'',skills:Array.isArray(savedProfile.skills)?savedProfile.skills:[],major:String(formData.get('major')||''),bio:savedProfile.bio||''}))
      setPreferences(current=>({...current,skills:Array.isArray(savedProfile.skills)?savedProfile.skills:normalizedSkills}))
      nav('/profile')
    }catch(error){
      setSaveError(error.message||'Could not update your profile. Please try again.')
    }finally{
      setSaving(false)
    }
  }
  return <PageFrame><main className="page-content destination-content"><h1 className="page-title-with-back"><Link to="/profile" aria-label="Back to profile"><ArrowLeft/></Link> Edit Profile</h1><form className="profile-form edit-profile-form" onSubmit={save}><label>Personal Information<input name="name" defaultValue={profile.name} required/><small>{profile.email}</small></label><label>Academic Information<input name="university" defaultValue={profile.university}/><input name="major" defaultValue={profile.major}/></label><SkillPicker label="Skills and Experience" value={skills} onChange={nextSkills=>setSkills(uniqueSkills(nextSkills))}/><label>Interests and Availability<input defaultValue={groups[3][1]}/></label><label>Teammate Preferences<input defaultValue={groups[4][1]}/></label><label>About<textarea name="bio" rows="3" defaultValue={profile.bio}/></label>{saveError&&<p className="form-error" role="alert">{saveError}</p>}<button className="button button-blue" type="submit" disabled={saving}>{saving?'Saving...':'Save Changes'}</button></form></main></PageFrame>
}
function AccountSettings(){const nav=useNavigate();const {profile,setRegistrationDraft,setVerificationEmail}=useAppState();const [expanded,setExpanded]=useState('');const [logoutError,setLogoutError]=useState('');const rows=['Email address','Password','Notifications','Privacy'];const logout=async()=>{setLogoutError('');try{const {error}=await supabase.auth.signOut();if(error)throw error;setRegistrationDraft(emptyRegistrationDraft);setVerificationEmail('');rememberPendingVerificationEmail('');nav('/login',{replace:true})}catch(error){setLogoutError(error.message||'Could not log out. Please try again.')}};return <PageFrame><main className="page-content destination-content"><h1 className="page-title-with-back"><Link to="/profile" aria-label="Back to profile"><ArrowLeft/></Link> Account Settings</h1><div className="settings-list">{rows.map(x=><section className="settings-item" key={x}><button onClick={()=>setExpanded(expanded===x?'':x)}>{x}<ChevronRight className={expanded===x?'turned':''}/></button>{expanded===x&&<div className="settings-detail">{x==='Notifications'?<label><input type="checkbox" defaultChecked/> Enable app notifications</label>:x==='Privacy'?<label><input type="checkbox" defaultChecked/> Show my profile to teammates</label>:x==='Email address'?<p>Current email: {profile.email}</p>:<p>Password changes are not connected to an account service in this prototype.</p>}</div>}</section>)}</div>{logoutError&&<p className="form-error" role="alert">{logoutError}</p>}<button className="button button-danger logout-button" onClick={logout}>Log Out</button></main></PageFrame>}
function FilterPanel({type='student',selected,onToggle,onApply,onClose}){
  const groups=filterGroupsFor(type)
  return <div className="filter-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)onClose()}}><section className="filter-sheet" role="dialog" aria-modal="true" aria-labelledby="filter-title"><div className="filter-title"><h2 id="filter-title">Filters</h2><button type="button" onClick={onClose} aria-label="Close filters"><X/></button></div>{groups.map(([key,title,items])=><section key={key}><h3>{title}</h3><div className="choice-row">{items.map(item=><button type="button" key={item} className={`choice-chip ${selected[key].includes(item)?'selected':''}`} aria-pressed={selected[key].includes(item)} onClick={()=>onToggle(key,item)}>{item}</button>)}</div></section>)}<section><h3>Availability &amp; team size</h3><p>Weekdays · Weekends · Flexible</p><p>Team limits: Medathon 2–4 · Smart Hajj 2–5 · Green Future 3–6</p></section><button type="button" className="button button-blue" onClick={onApply}>Apply Filters</button></section></div>
}

export default App
