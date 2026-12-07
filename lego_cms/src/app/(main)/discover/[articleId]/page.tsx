'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation'; 
import { Container, Row, Col, Badge, Button, Spinner, Form } from 'react-bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCalendar, faUser, faArrowLeft, faEye, faHeart, faComment, faVideo } from '@fortawesome/free-solid-svg-icons';
import { faHeart as faHeartRegular } from '@fortawesome/free-regular-svg-icons';
import Image from 'next/image';
import Link from 'next/link';
import { useAuth } from '../../contexts/AuthContext';
import { getYouTubeVideoId, isDirectVideoFile, isArticleVideo } from '@/component/VideoThumbnailPlayer';

// Simpan ID artikel yang sudah di-like oleh guest di memori JS (reset otomatis saat halaman di-refresh)
const guestLikedArticles = new Set<string>();

interface ArticleComment {
  _id?: string;
  user: string;
  text: string;
  createdAt: string;
}

interface Article {
  _id: string;
  title: string;
  content: string;
  category: string;
  thumbnail: string;
  videoUrl?: string;
  mediaType?: 'image' | 'video';
  createdAt: string;
  views?: number;
  likes?: number;
  likedBy?: string[];
  comments?: ArticleComment[];
}

export default function ArticleDetailPage() {
  const params = useParams();
  const articleId = params.articleId;
  const { user } = useAuth();

  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [hasLikedAsGuest, setHasLikedAsGuest] = useState(false);
  const [isLiking, setIsLiking] = useState(false);
  const hasViewedRef = useRef<string | null>(null);
  const commentsSectionRef = useRef<HTMLDivElement | null>(null);

  const API_URL = process.env.NEXT_PUBLIC_API_URL;
  const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL;

  const getMediaUrl = (path: string) => {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    return `${BASE_URL}${path.replace(/\\/g, '/')}`;
  };

  useEffect(() => {
    if (!articleId) return;
    setHasLikedAsGuest(guestLikedArticles.has(String(articleId)));

    if (hasViewedRef.current === String(articleId)) return;
    hasViewedRef.current = String(articleId);

    const fetchArticle = async () => {
      try {
        const res = await fetch(`${API_URL}/articles/${articleId}/view`, {
          method: 'POST',
        });
        
        if (!res.ok) {
          const fallbackRes = await fetch(`${API_URL}/articles/${articleId}`);
          if (!fallbackRes.ok) {
            setArticle(null);
          } else {
            const data = await fallbackRes.json();
            setArticle(data);
          }
        } else {
          const data = await res.json();
          setArticle(data);
        }
      } catch (error) {
        console.error('Error fetching article:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchArticle();
  }, [articleId]);

  const handleLike = async () => {
    if (!article || isLiking) return;

    // Cegah guest/anonymous melakukan spam like (hanya bisa sekali di memori sampai page di-refresh)
    if (!user && (hasLikedAsGuest || guestLikedArticles.has(article._id))) {
      return;
    }

    setIsLiking(true);
    if (!user) {
      guestLikedArticles.add(article._id);
      setHasLikedAsGuest(true);
    }

    try {
      const res = await fetch(`${API_URL}/articles/${article._id}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user?.id || null }),
      });
      if (res.ok) {
        const updated = await res.json();
        setArticle(updated);
      } else if (!user) {
        guestLikedArticles.delete(article._id);
        setHasLikedAsGuest(false);
      }
    } catch (error) {
      console.error('Error liking article:', error);
      if (!user) {
        guestLikedArticles.delete(article._id);
        setHasLikedAsGuest(false);
      }
    } finally {
      setIsLiking(false);
    }
  };

  const scrollToComments = () => {
    commentsSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!article || !commentText.trim()) return;
    setSubmittingComment(true);
    try {
      const res = await fetch(`${API_URL}/articles/${article._id}/comment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user: user?.username || 'Guest',
          text: commentText.trim(),
        }),
      });
      if (res.ok) {
        const updated = await res.json();
        setArticle(updated);
        setCommentText('');
      }
    } catch (error) {
      console.error('Error posting comment:', error);
    } finally {
      setSubmittingComment(false);
    }
  };

  if (loading) {
    return (
      <Container className="d-flex vh-100 justify-content-center align-items-center flex-column">
        <Spinner animation="border" role="status" className="mb-3" />
        <p className="text-muted">Loading article details...</p>
      </Container>
    );
  }

  if (!article) {
    return (
      <Container className="text-center py-5 my-5">
        <h2 className="fw-bold mb-3">Article Not Found</h2>
        <p className="text-muted mb-4">The article you are looking for does not exist or has been removed.</p>
        <Link 
          href="/discover" 
          className="btn btn-dark rounded-pill px-4"
          style={{ textDecoration: 'none' }}
        >
          <FontAwesomeIcon icon={faArrowLeft} className="me-2" />
          Back to Discover
        </Link>
      </Container>
    );
  }

  const isVideo = isArticleVideo(article);
  const coverUrl = getMediaUrl(article.thumbnail);
  const effectiveVideoUrl = article.videoUrl || (isDirectVideoFile(coverUrl) ? coverUrl : '');
  const ytId = effectiveVideoUrl ? getYouTubeVideoId(effectiveVideoUrl) : null;
  const isLiked = user ? Boolean(article.likedBy?.includes(user.id)) : hasLikedAsGuest;
  const isGuestLikeLocked = !user && hasLikedAsGuest;

  return (
    <main>
      <article className="py-5">
        <Container>
          <Row className="justify-content-center">
            <Col lg={8}>
              
              <Link href="/discover" className="text-decoration-none text-muted mb-4 d-inline-block">
                <FontAwesomeIcon icon={faArrowLeft} className="me-2" />
                Back to Articles
              </Link>

              <header className="mb-5">
                <div className="d-flex align-items-center gap-2 mb-3">
                  <Badge bg="warning" text="dark" className="px-3 py-2 rounded-pill">
                    {article.category}
                  </Badge>
                  {isVideo && (
                    <Badge bg="danger" className="px-3 py-2 rounded-pill d-flex align-items-center gap-1">
                      <FontAwesomeIcon icon={faVideo} /> Video Article
                    </Badge>
                  )}
                </div>
                
                <h1 className="fw-bold display-5 mb-4">{article.title}</h1>
                
                <div className="d-flex flex-wrap align-items-center text-muted gap-4">
                  <div className="d-flex align-items-center">
                    <FontAwesomeIcon icon={faCalendar} className="me-2" />
                    <span>
                      {new Date(article.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </span>
                  </div>
                  <div className="d-flex align-items-center">
                    <FontAwesomeIcon icon={faUser} className="me-2" />
                    <span>Admin</span>
                  </div>
                  <div className="d-flex align-items-center" title="Views">
                    <FontAwesomeIcon icon={faEye} className="me-2" />
                    <span>{article.views ?? 0}</span>
                  </div>
                  <div
                    className="d-flex align-items-center"
                    style={{
                      cursor: isGuestLikeLocked || isLiking ? 'default' : 'pointer',
                      opacity: isLiking ? 0.7 : 1,
                    }}
                    onClick={handleLike}
                    title={
                      isGuestLikeLocked
                        ? 'You already liked this article'
                        : isLiked
                          ? 'Click to Unlike'
                          : 'Click to Like'
                    }
                  >
                    <FontAwesomeIcon
                      icon={isLiked ? faHeart : faHeartRegular}
                      className="me-2 text-danger"
                    />
                    <span>{article.likes ?? 0}</span>
                  </div>
                  <div
                    className="d-flex align-items-center"
                    style={{ cursor: 'pointer' }}
                    onClick={scrollToComments}
                    title="Jump to comments"
                  >
                    <FontAwesomeIcon icon={faComment} className="me-2" />
                    <span>{article.comments?.length ?? 0}</span>
                  </div>
                </div>
              </header>

              {/* MEDIA PLAYER / THUMBNAIL SECTION */}
              <div className="position-relative w-100 mb-5 rounded-4 overflow-hidden shadow-sm" style={{ aspectRatio: '16/9', backgroundColor: '#000' }}>
                {isVideo && effectiveVideoUrl ? (
                  ytId ? (
                    <iframe
                      src={`https://www.youtube.com/embed/${ytId}?rel=0`}
                      title={article.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      style={{ width: '100%', height: '100%', border: 'none' }}
                    />
                  ) : (
                    <video
                      src={effectiveVideoUrl}
                      poster={coverUrl || undefined}
                      controls
                      playsInline
                      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    >
                      Your browser does not support the video tag.
                    </video>
                  )
                ) : (
                  <Image
                    src={coverUrl || '/images/placeholder-product.png'}
                    alt={article.title}
                    fill
                    style={{ objectFit: 'cover' }}
                    priority
                  />
                )}
              </div>

              <div 
                className="article-content fs-5 lh-lg text-dark"
                style={{ whiteSpace: 'pre-wrap', color: '#333' }}
              >
                {article.content}
              </div>

              {/* COMMENTS SECTION (SELALU TAMPIL) */}
              <div ref={commentsSectionRef} id="comments-section" className="mt-5 pt-4 border-top">
                <h5 className="fw-bold mb-3">
                  <FontAwesomeIcon icon={faComment} className="me-2" />
                  Comments ({article.comments?.length ?? 0})
                </h5>
                <Form onSubmit={handleCommentSubmit} className="mb-4">
                  <div className="d-flex gap-2">
                    <Form.Control
                      type="text"
                      placeholder="Write a comment..."
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                    />
                    <Button type="submit" variant="dark" disabled={submittingComment}>
                      {submittingComment ? 'Posting...' : 'Post'}
                    </Button>
                  </div>
                </Form>
                {article.comments && article.comments.length > 0 ? (
                  <div className="d-flex flex-column gap-3">
                    {article.comments.map((c, idx) => (
                      <div key={c._id || idx} className="p-3 bg-light rounded-3">
                        <div className="d-flex justify-content-between mb-1">
                          <strong className="small">{c.user}</strong>
                          <small className="text-muted">
                            {new Date(c.createdAt).toLocaleDateString('id-ID')}
                          </small>
                        </div>
                        <p className="mb-0 small">{c.text}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted small">No comments yet.</p>
                )}
              </div>

              <hr className="my-5" />

              <div className="text-center">
                <p className="fw-bold mb-3">Enjoyed this article?</p>
                <Link href="/discover" className="btn btn-outline-dark rounded-pill px-4" style={{ textDecoration: 'none' }}>
                  Read More Articles
                </Link>
              </div>

            </Col>
          </Row>
        </Container>
      </article>
    </main>
  );
}
