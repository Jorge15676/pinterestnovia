import { describe, expect, it } from 'vitest'
import { getPinVideoSource, isVideoPin, isVideoUrl, upgradePinImage } from './images'

describe('pin video sources', () => {
  it('recognizes direct video and HLS URLs, including query strings', () => {
    expect(isVideoUrl('https://cdn.example/video.mp4?token=sample')).toBe(true)
    expect(isVideoUrl('https://cdn.example/stream.m3u8?token=sample')).toBe(true)
  })

  describe('pin image URLs', () => {
    it('uses the first Pinterest image when URLs were concatenated', () => {
      expect(
        upgradePinImage(
          'https://i.pinimg.com/236x/first.jpghttps://i.pinimg.com/236x/second.jpg',
        ),
      ).toBe('https://i.pinimg.com/736x/first.jpg')
    })
  })

  it('returns a video URL for a video pin with a separate poster', () => {
    expect(
      getPinVideoSource({
        type: 'video',
        image_url: 'https://cdn.example/poster.jpg',
        media_url: 'https://cdn.example/video.mp4',
      }),
    ).toBe('https://cdn.example/video.mp4')
  })

  it('does not use an image poster as the video source', () => {
    expect(
      getPinVideoSource({
        type: 'video',
        image_url: 'https://cdn.example/poster.jpg',
        media_url: 'https://cdn.example/poster.jpg',
      }),
    ).toBeNull()
    expect(
      getPinVideoSource({
        type: 'image',
        image_url: 'https://cdn.example/poster.jpg',
        media_url: 'https://cdn.example/poster.jpg',
      }),
    ).toBeNull()
  })

  it('recognizes video pins even when only their poster was saved', () => {
    expect(
      isVideoPin({
        type: 'video',
        image_url: 'https://cdn.example/poster.jpg',
        media_url: 'https://cdn.example/poster.jpg',
      }),
    ).toBe(true)
    expect(
      isVideoPin({
        type: 'image',
        image_url: 'https://cdn.example/poster.jpg',
        media_url: 'https://cdn.example/poster.jpg',
      }),
    ).toBe(false)
  })
})
