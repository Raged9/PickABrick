'use client';

import { useState, useEffect } from 'react';
import { Container, Table, Button, Badge, Spinner, Row, Col, Card } from 'react-bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faEye, faHeart, faComment, faVideo, faImage, faNewspaper, faChartLine } from '@fortawesome/free-solid-svg-icons';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { isArticleVideo } from '@/component/VideoThumbnailPlayer';

interface Article {
  _id: string;
  title: string;
  category: string;
  status: string;
  createdAt: string;
  thumbnail?: string;
  videoUrl?: string;
  mediaType?: 'image' | 'video';
  views?: number;
  likes?: number;
  comments?: { user: string; text: string; createdAt: string }[];
}

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function AdminDashboard() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const fetchArticles = async () => {
    try {
      const res = await fetch(`${API_URL}/articles`);
      const data = await res.json();
      setArticles(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchArticles();
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this article?')) return;

    try {
      const res = await fetch(`${API_URL}/articles/${id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        setArticles(prev => prev.filter(article => article._id !== id));
        alert('Article deleted!');
      } else {
        alert('Failed to delete');
      }
    } catch (error) {
      alert('Error deleting article');
    }
  };

  if (loading) return <Container className="p-5 text-center"><Spinner animation="border" /></Container>;

  // Hitung total keseluruhan artikel & engagement
  const totalArticles = articles.length;
  const publishedCount = articles.filter(a => a.status === 'published').length;
  const draftCount = totalArticles - publishedCount;
  const totalViews = articles.reduce((sum, a) => sum + (a.views ?? 0), 0);
  const totalLikes = articles.reduce((sum, a) => sum + (a.likes ?? 0), 0);
  const totalComments = articles.reduce((sum, a) => sum + (a.comments?.length ?? 0), 0);
  const totalEngagement = totalLikes + totalComments;
  const engagementRate = totalViews > 0 ? ((totalEngagement / totalViews) * 100).toFixed(1) : '0.0';

  return (
    <Container className="py-5">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="fw-bold mb-0">Admin Dashboard - Articles</h2>
        <Link href="/admin/article_new" className="btn btn-primary">
          + Create New Article
        </Link>
      </div>

      {/* Ringkasan Total Keseluruhan Artikel & Engagement */}
      <Row className="g-3 mb-4 row-cols-1 row-cols-sm-2 row-cols-lg-5">
        <Col>
          <Card className="shadow-sm border-0 h-100" style={{ borderLeft: '4px solid #0d6efd' }}>
            <Card.Body className="p-3">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <small className="text-muted fw-bold">TOTAL ARTICLES</small>
                <FontAwesomeIcon icon={faNewspaper} className="text-primary" />
              </div>
              <h3 className="fw-bold mb-1">{totalArticles.toLocaleString('id-ID')}</h3>
              <small className="text-muted">
                {publishedCount} Published · {draftCount} Draft
              </small>
            </Card.Body>
          </Card>
        </Col>
        <Col>
          <Card className="shadow-sm border-0 h-100" style={{ borderLeft: '4px solid #0dcaf0' }}>
            <Card.Body className="p-3">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <small className="text-muted fw-bold">TOTAL VIEWS</small>
                <FontAwesomeIcon icon={faEye} className="text-info" />
              </div>
              <h3 className="fw-bold mb-1">{totalViews.toLocaleString('id-ID')}</h3>
              <small className="text-muted">All articles combined</small>
            </Card.Body>
          </Card>
        </Col>
        <Col>
          <Card className="shadow-sm border-0 h-100" style={{ borderLeft: '4px solid #dc3545' }}>
            <Card.Body className="p-3">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <small className="text-muted fw-bold">TOTAL LIKES</small>
                <FontAwesomeIcon icon={faHeart} className="text-danger" />
              </div>
              <h3 className="fw-bold mb-1">{totalLikes.toLocaleString('id-ID')}</h3>
              <small className="text-muted">User appreciations</small>
            </Card.Body>
          </Card>
        </Col>
        <Col>
          <Card className="shadow-sm border-0 h-100" style={{ borderLeft: '4px solid #ffc107' }}>
            <Card.Body className="p-3">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <small className="text-muted fw-bold">TOTAL COMMENTS</small>
                <FontAwesomeIcon icon={faComment} className="text-warning" />
              </div>
              <h3 className="fw-bold mb-1">{totalComments.toLocaleString('id-ID')}</h3>
              <small className="text-muted">Reader discussions</small>
            </Card.Body>
          </Card>
        </Col>
        <Col>
          <Card className="shadow-sm border-0 h-100" style={{ borderLeft: '4px solid #198754' }}>
            <Card.Body className="p-3">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <small className="text-muted fw-bold">ENGAGEMENT</small>
                <FontAwesomeIcon icon={faChartLine} className="text-success" />
              </div>
              <h3 className="fw-bold mb-1">{totalEngagement.toLocaleString('id-ID')}</h3>
              <small className="text-muted">
                Rate: <strong>{engagementRate}%</strong> of views
              </small>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <div className="card shadow-sm border-0">
        <div className="card-body p-0">
          <Table responsive hover className="mb-0">
            <thead className="bg-light">
              <tr>
                <th className="p-3">Title</th>
                <th className="p-3">Type</th>
                <th className="p-3">Category</th>
                <th className="p-3">Status</th>
                <th className="p-3">Stats</th>
                <th className="p-3">Date</th>
                <th className="p-3 text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {articles.map((article) => {
                const isVideo = isArticleVideo(article);
                return (
                  <tr key={article._id} style={{ verticalAlign: 'middle' }}>
                    <td className="p-3 fw-semibold">
                      <div className="d-flex align-items-center gap-2">
                        <span>{article.title}</span>
                      </div>
                    </td>
                    <td className="p-3">
                      {isVideo ? (
                        <Badge bg="danger" className="d-inline-flex align-items-center gap-1">
                          <FontAwesomeIcon icon={faVideo} /> Video
                        </Badge>
                      ) : (
                        <Badge bg="secondary" className="d-inline-flex align-items-center gap-1">
                          <FontAwesomeIcon icon={faImage} /> Image
                        </Badge>
                      )}
                    </td>
                    <td className="p-3"><Badge bg="info">{article.category}</Badge></td>
                    <td className="p-3">
                      <Badge bg={article.status === 'published' ? 'success' : 'secondary'}>
                        {article.status}
                      </Badge>
                    </td>
                    <td className="p-3 text-muted small">
                      <div className="d-flex align-items-center gap-3">
                        <span title="Views">
                          <FontAwesomeIcon icon={faEye} className="me-1" />
                          {article.views ?? 0}
                        </span>
                        <span title="Likes">
                          <FontAwesomeIcon icon={faHeart} className="me-1 text-danger" />
                          {article.likes ?? 0}
                        </span>
                        <span title="Comments">
                          <FontAwesomeIcon icon={faComment} className="me-1" />
                          {article.comments?.length ?? 0}
                        </span>
                      </div>
                    </td>
                    <td className="p-3 text-muted">
                      {new Date(article.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-3 text-end">
                      <Link 
                        href={`/admin/article/${article._id}`} 
                        className="btn btn-sm btn-outline-primary me-2"
                      >
                        Edit
                      </Link>
                      <Button 
                        variant="outline-danger" 
                        size="sm"
                        onClick={() => handleDelete(article._id)}
                      >
                        Delete
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
          {articles.length === 0 && (
            <div className="text-center py-5 text-muted">No articles found.</div>
          )}
        </div>
      </div>
    </Container>
  );
}
