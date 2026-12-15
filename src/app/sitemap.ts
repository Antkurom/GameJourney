import type {MetadataRoute} from 'next';
import {publicSiteUrl} from '@/lib/site-url';
export default function sitemap():MetadataRoute.Sitemap{return [{url:publicSiteUrl()+'/',changeFrequency:'monthly',priority:1}];}
