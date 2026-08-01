import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Editor, Element, Frame } from '@craftjs/core';
import type { ResumeObject } from '@cvgs/core';
import { TEMPLATE_RENDERERS } from './features/template/registry.js';
import { PagedSheet } from './features/template/PagedSheet.js';
import { DocumentPresentationProvider } from './features/template/presentation-context.js';
import './styles.css';
import './features/template/designer.css';

const R: ResumeObject = {
  name: 'Starlin Gil Cruz',
  contact: {
    location: 'Santo Domingo Dominican Republic',
    email: 'starlin.gil.cruz@gmail.com',
    phone: '+1 849-650-2294',
  },
  links: [
    {
      label: 'LinkedIn',
      url: 'https://www.linkedin.com/in/starlin-gil-cruz-951316110/',
    },
    { label: 'GitHub', url: 'https://github.com/starlingilcruz' },
  ],
  headline: 'Senior Software Engineer',
  summary:
    'Senior Software Engineer with 10 years of experience building and modernizing backend, web, and mobile platforms across healthcare, fintech, education, and e-commerce. Specialized in Node.js, TypeScript, NestJS, Python, distributed systems, and event-driven architecture. Experienced in designing secure APIs, improving PostgreSQL and Redis performance, implementing cloud-native infrastructure, and establishing observability and CI/CD practices across Azure, AWS and GCP.',
  skills: [
    {
      category: 'Technical',
      items: [
        'Node.js',
        'TypeScript',
        'NestJS',
        'Python',
        'FastAPI',
        'Django',
        'Pydantic',
        'GraphQL',
        'REST APIs',
        'GRPC',
        'React',
        'React Native',
        'TanStack Query',
        'Zustand',
        'HTML5',
        'CSS3',
        'PostgreSQL',
        'MySQL',
        'Redis',
        'Prisma',
        'SQLAlchemy',
        'RabbitMQ',
        'AWS SQS',
        'AWS SNS',
        'AWS',
        'Azure',
        'GCP',
        'Kubernetes',
        'Docker',
        'Helm',
        'Terraform',
        'GitLab CI/CD',
        'GitHub Actions',
        'Azure Pipelines',
        'Lambda',
        'API Gateway',
        'ECS',
        'EKS',
        'Cognito',
        'S3',
        'Route 53',
        'Distributed Systems',
        'Microservices',
        'Event-Driven Architecture',
        'Domain-Driven Design',
        'Serverless Architecture',
        'OWASP',
        'Jest',
        'OpenAPI',
        'Swagger',
        'Sentry',
        'Prometheus',
        'Grafana',
        'Claude',
        'Codex',
        'OpenSpec',
      ],
    },
    {
      category: 'Languages',
      items: ['English, Professional proficiency', 'Spanish, Native'],
    },
  ],
  experience: [
    {
      company: 'Doral Health & Wellness',
      title: 'Senior Software Engineer',
      start: '2024-01',
      end: 'Current',
      tech: [],
      bullets: [
        'Designed and implemented NestJS microservices using domain-driven design and Azure Event Grid to support independently deployable workflows.',
        'Improved API and application security by applying OWASP practices and integrating automated vulnerability scanning into CI pipelines.',
        'Optimized backend performance through PostgreSQL query tuning, indexing, and Redis caching, reducing database load and API latency.',
        'Delivered web and mobile features using React Native, TanStack Query, and Zustand for efficient API state and UI state management.',
        'Built and maintained Azure Pipelines and GitHub Actions workflows for testing, containerized releases, and environment specific deployments.',
        'Instrumented services with Sentry, Prometheus, and Grafana for error tracking, performance monitoring, and service-health visibility.',
      ],
    },
    {
      company: 'Digital Enhancements, LLC.',
      title: 'Technical Lead',
      start: '2021-12',
      end: '2023-02',
      tech: [],
      bullets: [
        'Oversaw the architecture of a high-availability e-commerce platform on GCP, using NestJS and FastAPI microservices and Docker to maintain 99.9% system uptime.',
        'Led a cross-functional team of 6 engineers, drove technical roadmaps, and enforced coding standards that reduced production bugs by 40%.',
        'Designed cloud-native deployments across Cloud Run and GKE, tuning resource allocation and autoscaling policies for seasonal traffic changes.',
      ],
    },
  ],
  education: [
    {
      school: 'EOI - Madrid, Spain',
      degree: "Master's Degree",
      field: 'Business Intelligence and Big Data',
      start: '2018-10',
      end: '2019-10',
    },
    {
      school: 'UTESA - Santo Domingo, Dominican Republic',
      degree: 'Bachelor of Science',
      field: 'Software Engineering',
      start: '2013-01',
      end: '2017-06',
    },
  ],
  certifications: [],
};

const { Document, resolver, sheetClassName } = TEMPLATE_RENDERERS.executive;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <div className="designer__canvas" style={{ padding: 24 }}>
      <div className="tpl-editor">
        <DocumentPresentationProvider>
          <Editor resolver={resolver} enabled={false}>
            <PagedSheet measureKey="preview" sheetClassName={sheetClassName}>
              <Frame>
                <Element is={Document} resume={R} />
              </Frame>
            </PagedSheet>
          </Editor>
        </DocumentPresentationProvider>
      </div>
    </div>
  </StrictMode>,
);
