import React from 'react';
import { render, screen } from '@testing-library/react';
import ContentCard from '@/components/ContentCard';
import mockData from '../fixtures/movies.json';

describe('ContentCard Component', () => {
  const mockMovie = mockData[0] as any;
  const mockSeries = mockData[1] as any;

  it('renders a movie card correctly', () => {
    render(<ContentCard item={mockMovie} />);
    
    // Check title and year
    expect(screen.getByText('Inception')).toBeInTheDocument();
    expect(screen.getAllByText('2010').length).toBeGreaterThan(0);
    
    // Check type pill
    expect(screen.getByText('Movie')).toBeInTheDocument();
    
    // Check link destination
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/watch/movie/1');
  });

  it('renders a series card correctly', () => {
    render(<ContentCard item={mockSeries} />);
    
    // Check title and year
    expect(screen.getByText('Stranger Things')).toBeInTheDocument();
    expect(screen.getAllByText('2016').length).toBeGreaterThan(0);
    
    // Check type pill
    expect(screen.getByText('Series')).toBeInTheDocument();
    
    // Check link destination
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/watch/series/101');
  });

  it('displays the rank when provided', () => {
    render(<ContentCard item={mockMovie} rank={1} />);
    expect(screen.getByText('1')).toBeInTheDocument();
  });
});
