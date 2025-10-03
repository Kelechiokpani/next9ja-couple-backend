import Ffmpeg from 'fluent-ffmpeg';
import { PassThrough } from 'stream';
import { existsSync, rm, stat, unlink } from 'fs';
import path from 'path';
import ffmpegPath from 'ffmpeg-static';
import { mkdirSync } from 'fs';
import { ObjectId } from 'mongoose';

Ffmpeg.setFfmpegPath(ffmpegPath as string);

// Define an enum for web-compatible video formats
enum VideoFormat {
	MP4 = 'mp4',
	WebM = 'webm',
	Ogg = 'ogg'
}

enum ProcessKeys {
	convertVideo = 'convertVideo',
	getThumbnail = 'getThumbnail',
	generateHLSStreams = 'generateHLSStreams'
}

export type MediaQuality = 'high' | 'medium' | 'low';

type ThumbnailOptions = {
	time: number;
	mode: 'buffer' | 'file';
	outputPath?: string;
	filename: string;
	folder: string;
};

const quality = {
	high: '1920x1080',
	medium: '1280x720',
	low: '640x480'
};

interface Progress {
	frames: number;
	currentFps: number;
	currentKbps: number | null; // Using null for NaN
	targetSize: number | null; // Using null for NaN
	timemark: string;
	percent: number;
}

interface MediaProcess {
	method: keyof typeof ProcessKeys;
	progress: Progress;
	processId: string;
}

class MediaProcessor {
	private processStore: Map<string, { process: Ffmpeg.FfmpegCommand; outputPath?: string }> = new Map();
	private readonly rootDir: string;
	
	constructor(private readonly url: string) {
		this.url = url;
		this.rootDir = path.join(process.cwd(), 'media');
	}
	
	/**
	 * Generates a thumbnail for the video at the specified options.
	 * @param options Object containing the options for thumbnail generation.
	 * @param processId
	 * @returns Promise<Buffer | string> Promise that resolves with the thumbnail image as a Buffer or the file path.
	 */
	getThumbnail(options: ThumbnailOptions, processId: string): Promise<Buffer | string> {
		return new Promise((resolve, reject) => {
			if (!processId) return reject(new Error('Invalid processId'));
			const params = {
				timestamps: [options.time],
				filename: options.filename,
				folder: path.join(this.rootDir, options.folder)
			};
			
			this.ensureDirectoryExists(params.folder);
			
			if (options.mode === 'buffer') {
				const stream = new PassThrough();
				let chunks: Buffer[] = [];
				const ffmpegProcess = Ffmpeg(this.url);
				
				ffmpegProcess.screenshots(params).pipe(stream);
				
				stream.on('data', chunk => {
					chunks.push(chunk);
				});
				
				stream.on('end', () => {
					console.log('Thumbnail has been generated.');
					resolve(Buffer.concat(chunks));
				});
				
				stream.on('error', err => {
					console.error('Error generating thumbnail:', err);
					reject(err);
				});
				
				this.processStore.set(`${processId}_${ProcessKeys.getThumbnail}`, { process: ffmpegProcess });
				return;
			}
			
			if (options.mode === 'file') {
				if (!options.outputPath || !options.filename) {
					reject(new Error("outputPath and filename must be provided for 'file' mode"));
					return;
				}
				
				const ffmpegProcess = Ffmpeg(this.url);
				const outputPath = path.join(this.rootDir, options.outputPath);
				ffmpegProcess.screenshots(params)
					.on('end', () => {
						console.log(`Thumbnail has been saved to ${outputPath}`);
						resolve(outputPath);
					})
					.on('error', err => {
						console.error('Error generating thumbnail:', err);
						reject(err);
					});
				
				this.processStore.set(processId, { process: ffmpegProcess, outputPath: outputPath });
				return;
			}
			
			reject(new Error('Invalid mode'));
		});
	}
	
	/**
	 * Public method to delete the output file to clean up after operations.
	 * This allows external control of when cleanup should happen.
	 * @param path Path to the file that needs to be deleted.
	 * @param disabled
	 */
	public cleanupOutput(path: string | undefined, disabled: boolean = false): Promise<void> {
		return new Promise((resolve, reject) => {
			if (disabled) return resolve();
			stat(path as string, (err, stats) => {
				if (err) {
					console.error(`Failed to access ${path}: ${err}`);
					return reject(err);
				}
				
				if (stats.isDirectory()) {
					rm(path as string, { recursive: true, force: true }, err => {
						if (err) {
							console.error(`Failed to delete directory at ${path}: ${err}`);
							return reject(err);
						}
						console.log(`Successfully deleted directory at ${path}`);
						resolve();
					});
				} else {
					unlink(path as string, err => {
						if (err) {
							console.error(`Failed to delete file at ${path}: ${err}`);
							return reject(err);
						}
						console.log(`Successfully deleted file at ${path}`);
						resolve();
					});
				}
			});
		});
	}
	
	/**
	 * Converts the video to a different format using an enum to specify the format.
	 * @param format The desired video format (e.g., VideoFormat.MP4).
	 * @param outputPath Path where the converted video will be saved.
	 * @param processId
	 * @param progressCallback
	 * @returns Promise<string> Promise that resolves with the full path to the converted video.
	 */
	convertVideo(format: VideoFormat, outputPath: string, processId: string, progressCallback?: (progress: MediaProcess) => void): Promise<string> {
		return new Promise((resolve, reject) => {
			if (!processId) return reject(new Error('Invalid processId'));
			const outputFilePath = path.join(this.rootDir, `${processId}_converted.${format}`);
			this.ensureDirectoryExists(outputPath);
			const ffmpegProcess = Ffmpeg(this.url);
			ffmpegProcess.toFormat(format)
				.save(outputFilePath)
				.on('end', () => {
					resolve(outputFilePath);
				})
				.on('progress', (progress: Progress) => {
					progressCallback?.({
						method: 'convertVideo',
						progress,
						processId
					});
				})
				.on('error', (err: any) => {
					reject(err);
				});
			
			this.processStore.set(`${processId}_convertVideo`, { process: ffmpegProcess, outputPath });
		});
	}
	
	/**
	 * Generates HLS streams in multiple qualities.
	 * @param outputPath Base output path where HLS files will be stored.
	 * @param mediaQuality
	 * @param processId
	 * @param progressCallback
	 */
	generateHLSStreams(outputPath: string, mediaQuality: MediaQuality, processId: string, progressCallback: (progress: MediaProcess) => void): Promise<string> {
		if (!processId) return Promise.reject(new Error('Invalid processId'));
		return this.createHLSStream(outputPath, mediaQuality, quality[mediaQuality], processId, progressCallback);
	}
	
	/**
	 * Helper method to create an HLS stream for a given resolution.
	 * @param basePath Base path for HLS output.
	 * @param qualityDir Directory name based on quality.
	 * @param resolution Resolution for the output stream.
	 * @param processId
	 * @param progressCallback
	 */
	private createHLSStream(basePath: string, qualityDir: MediaQuality, resolution: string, processId: string, progressCallback: (progress: MediaProcess) => void): Promise<string> {
		return new Promise((resolve, reject) => {
			if (!processId) return reject(new Error('Invalid processId'));
			if (this.processStore.get(processId)) throw new Error(`Process id ${processId} already exists`);
			const dir = path.join(this.rootDir, basePath, qualityDir);
			const file = 'index.m3u8';
			this.ensureDirectoryExists(dir);
			const ffmpegProcess = Ffmpeg(this.url);
			ffmpegProcess.outputOptions([
				'-profile:v baseline',
				'-level 3.0',
				`-s ${resolution}`,
				'-start_number 0',
				'-hls_time 10',
				'-hls_list_size 0',
				'-f hls'
			])
				.output(path.join(dir, file))
				.on('end', () => {
					console.log(path.join(dir, file));
					console.log(`HLS stream generated for ${qualityDir} quality at ${resolution}`);
					resolve(path.join(dir));
				})
				.on('progress', (progress: Progress) => {
					progressCallback({ method: 'generateHLSStreams',
						progress:{
							...progress,
							percent: Math.round(progress?.percent || 0)
						},
						processId });
				})
				.on('error', (err: any) => {
					console.error(`Error generating ${qualityDir} quality HLS stream:`, err);
					reject(err);
				})
				.run();
			
			this.processStore.set(`${processId}_${qualityDir}`, { process: ffmpegProcess, outputPath: dir });
		});
	}
	
	/**
	 * Ensures that a directory exists. If it doesn't, it creates it.
	 * @param dirPath - The path of the directory to ensure.
	 */
	ensureDirectoryExists(dirPath: string): void {
		if (!existsSync(dirPath)) {
			mkdirSync(dirPath, { recursive: true });
			console.log(`Directory created: ${dirPath}`);
		} else {
			console.log(`Directory already exists: ${dirPath}`);
		}
	}
	
	/**
	 * Cancels the Media Processing in FFmpeg process and removes its incomplete output files.
	 * This will cancel all process in that instance
	 */
	cancelMediaProcess(processKey: ProcessKeys): void {
		const processEntry = this.processStore.get(processKey);
		if (!processEntry) return console.log(`No ${processKey} FFmpeg process is running.`);
		
		if (processEntry) {
			processEntry.process.kill('SIGKILL');
			console.log(`${processKey} FFmpeg process has been cancelled.`);
			
			// Attempt to clean up the incomplete output file
			this.cleanupOutput(processEntry.outputPath).then(() => {
				console.log(`Cleanup of incomplete ${processKey} file complete.`);
			}).catch(err => {
				console.error(`Failed to clean up incomplete ${processKey} file:`, err);
			});
			
			this.processStore.delete(processKey);  // Remove the process entry from the map
		}
	}
	
	/**
	 * Cancels the Media Processing in FFmpeg process and removes its incomplete output files.
	 * This will only cancel the process using processId
	 */
	cancelMediaProcessUsingProcessId(processId: string): void {
		const processEntry = this.processStore.get(processId);
		if (!processEntry) return console.log(`No ${processId} FFmpeg process is running.`);
		
		if (processEntry) {
			processEntry.process.kill('SIGKILL');
			console.log(`${processId} FFmpeg process has been cancelled.`);
			
			// Attempt to clean up the incomplete output file
			this.cleanupOutput(processEntry.outputPath).then(() => {
				console.log(`Cleanup of incomplete ${processId} file complete.`);
			}).catch(err => {
				console.error(`Failed to clean up incomplete ${processId} file:`, err);
			});
			
			this.processStore.delete(processId);  // Remove the process entry from the map
		}
	}
}

export default MediaProcessor;
export { VideoFormat, ThumbnailOptions, ProcessKeys };
